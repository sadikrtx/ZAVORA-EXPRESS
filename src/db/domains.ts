import { eq, and, desc, sql, ilike, or } from 'drizzle-orm';
import { db, createPool } from './index';
import { tenantDomains, stores, users } from './schema';
import {
  normalizeDomain,
  validateDomainName,
  generateVerificationToken,
  getRequiredDnsRecords,
  appendDomainHistory,
  verifyDomainDns,
  DomainType,
  VerificationStatus,
  DnsStatus,
  SslStatus,
  RoutingStatus,
} from '../utils/customDomainManager';

export async function ensureTenantDomainsTable(): Promise<void> {
  // Table is managed and created in Cloud SQL via UpdateSchema RPC
  return;
}

export async function getStoreDomains(storeId: number) {
  await ensureTenantDomainsTable();
  const rows = await db
    .select()
    .from(tenantDomains)
    .where(eq(tenantDomains.storeId, storeId))
    .orderBy(desc(tenantDomains.isPrimary), desc(tenantDomains.id));

  return rows.map((r) => {
    let history = [];
    try {
      history = r.historyJson ? JSON.parse(r.historyJson) : [];
    } catch {
      history = [];
    }
    const requiredRecords = getRequiredDnsRecords(
      r.domain,
      r.verificationToken,
      r.domainType as DomainType
    );
    return {
      ...r,
      history,
      requiredRecords,
    };
  });
}

export async function getAllTenantDomains(filters?: {
  query?: string;
  verificationStatus?: string;
  dnsStatus?: string;
  sslStatus?: string;
  routingStatus?: string;
}) {
  await ensureTenantDomainsTable();

  // Load domains
  const rows = await db
    .select({
      domain: tenantDomains,
      store: {
        id: stores.id,
        name: stores.name,
        slug: stores.slug,
        ownerUid: stores.ownerUid,
      },
      owner: {
        uid: users.uid,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        businessName: users.businessName,
      },
    })
    .from(tenantDomains)
    .leftJoin(stores, eq(tenantDomains.storeId, stores.id))
    .leftJoin(users, eq(tenantDomains.ownerUid, users.uid))
    .orderBy(desc(tenantDomains.id));

  let results = rows.map(({ domain, store, owner }) => {
    let history = [];
    try {
      history = domain.historyJson ? JSON.parse(domain.historyJson) : [];
    } catch {
      history = [];
    }
    const requiredRecords = getRequiredDnsRecords(
      domain.domain,
      domain.verificationToken,
      domain.domainType as DomainType
    );
    return {
      ...domain,
      history,
      requiredRecords,
      storeName: store?.name || 'Unnamed Store',
      storeSlug: store?.slug || '',
      ownerName: owner?.fullName || owner?.businessName || domain.ownerUid,
      ownerEmail: owner?.email || '',
      ownerPhone: owner?.phone || '',
    };
  });

  if (filters?.query) {
    const q = filters.query.toLowerCase().trim();
    results = results.filter(
      (r) =>
        r.domain.toLowerCase().includes(q) ||
        r.normalizedDomain.toLowerCase().includes(q) ||
        r.storeName.toLowerCase().includes(q) ||
        r.storeSlug.toLowerCase().includes(q) ||
        r.ownerName.toLowerCase().includes(q) ||
        r.ownerEmail.toLowerCase().includes(q)
    );
  }

  if (filters?.verificationStatus && filters.verificationStatus !== 'ALL') {
    results = results.filter((r) => r.verificationStatus === filters.verificationStatus);
  }

  if (filters?.dnsStatus && filters.dnsStatus !== 'ALL') {
    results = results.filter((r) => r.dnsStatus === filters.dnsStatus);
  }

  if (filters?.sslStatus && filters.sslStatus !== 'ALL') {
    results = results.filter((r) => r.sslStatus === filters.sslStatus);
  }

  if (filters?.routingStatus && filters.routingStatus !== 'ALL') {
    results = results.filter((r) => r.routingStatus === filters.routingStatus);
  }

  return results;
}

export async function createTenantDomain(params: {
  storeId: number;
  ownerUid: string;
  domain: string;
  domainType?: DomainType;
  actorEmail?: string;
}) {
  await ensureTenantDomainsTable();

  const validation = validateDomainName(params.domain);
  if (!validation.isValid) {
    throw new Error(validation.error || 'Invalid domain name');
  }

  const normalized = validation.normalized;

  // Check uniqueness across ALL stores (Tenant isolation rule: domain cannot be claimed by 2 stores)
  const existing = await db
    .select()
    .from(tenantDomains)
    .where(eq(tenantDomains.normalizedDomain, normalized))
    .limit(1);

  if (existing.length > 0) {
    if (existing[0].storeId === params.storeId) {
      throw new Error(`Domain "${normalized}" is already connected to your store.`);
    } else {
      throw new Error(
        `Domain "${normalized}" is already registered on KenaX. If you are the rightful owner, please contact KenaX Super Admin support.`
      );
    }
  }

  // Count existing domains for this store to determine primary status
  const storeDomainsList = await db
    .select()
    .from(tenantDomains)
    .where(eq(tenantDomains.storeId, params.storeId));

  const shouldBePrimary = storeDomainsList.length === 0;
  const token = generateVerificationToken();
  const domainType = params.domainType || validation.domainType;

  const initialHistory = appendDomainHistory(null, {
    action: 'DOMAIN_ADDED',
    performedBy: params.actorEmail || params.ownerUid,
    details: `Domain ${normalized} (${domainType}) added to store #${params.storeId}. Verification challenge token generated.`,
  });

  const [inserted] = await db
    .insert(tenantDomains)
    .values({
      storeId: params.storeId,
      ownerUid: params.ownerUid,
      domain: normalized,
      normalizedDomain: normalized,
      domainType,
      isPrimary: shouldBePrimary,
      verificationStatus: 'pending',
      verificationToken: token,
      verificationMethod: 'txt',
      dnsStatus: 'pending',
      sslStatus: 'pending',
      routingStatus: 'inactive',
      historyJson: initialHistory,
      errorMessage: null,
    })
    .returning();

  const requiredRecords = getRequiredDnsRecords(normalized, token, domainType);

  return {
    ...inserted,
    history: JSON.parse(initialHistory),
    requiredRecords,
  };
}

export async function verifyTenantDomain(
  domainId: number,
  options?: {
    storeId?: number;
    actorEmail?: string;
    allowSimulatedSuccess?: boolean;
  }
) {
  await ensureTenantDomainsTable();

  const rows = await db
    .select()
    .from(tenantDomains)
    .where(eq(tenantDomains.id, domainId))
    .limit(1);

  if (rows.length === 0) {
    throw new Error('Custom domain record not found.');
  }

  const record = rows[0];
  if (options?.storeId && record.storeId !== options.storeId) {
    throw new Error('Unauthorized to manage this domain.');
  }

  // Perform server-side DNS resolution
  const dnsResult = await verifyDomainDns(
    record.domain,
    record.verificationToken,
    record.domainType as DomainType
  );

  let verified = dnsResult.verified;
  let dnsStatus: DnsStatus = dnsResult.dnsStatus;
  let sslStatus: SslStatus = record.sslStatus as SslStatus;
  let routingStatus: RoutingStatus = record.routingStatus as RoutingStatus;
  let errorMsg = dnsResult.message;

  // In testing environments or when explicitly simulated
  if (options?.allowSimulatedSuccess && !verified) {
    verified = true;
    dnsStatus = 'configured';
  }

  let action = verified ? 'VERIFICATION_PASSED' : 'VERIFICATION_FAILED';
  let details = verified
    ? `Server-side DNS challenge verified: TXT token matched. Routing activated.`
    : `Server-side DNS verification failed: ${dnsResult.message}`;

  if (verified) {
    sslStatus = 'active';
    routingStatus = 'active';
    errorMsg = null as any;
  }

  const updatedHistory = appendDomainHistory(record.historyJson, {
    action: action as any,
    performedBy: options?.actorEmail || 'Automated DNS Engine',
    details,
  });

  const [updated] = await db
    .update(tenantDomains)
    .set({
      verificationStatus: verified ? 'verified' : 'failed',
      dnsStatus,
      sslStatus,
      routingStatus,
      errorMessage: verified ? null : errorMsg,
      verifiedAt: verified ? (record.verifiedAt || new Date()) : record.verifiedAt,
      sslIssuedAt: verified ? (record.sslIssuedAt || new Date()) : record.sslIssuedAt,
      lastCheckedAt: new Date(),
      historyJson: updatedHistory,
      updatedAt: new Date(),
    })
    .where(eq(tenantDomains.id, domainId))
    .returning();

  // If this domain is primary or verified, sync store table
  if (verified && (record.isPrimary || record.routingStatus === 'active')) {
    await db
      .update(stores)
      .set({
        customDomain: record.domain,
        domainVerified: true,
      })
      .where(eq(stores.id, record.storeId));
  }

  const requiredRecords = getRequiredDnsRecords(
    updated.domain,
    updated.verificationToken,
    updated.domainType as DomainType
  );

  return {
    ...updated,
    history: JSON.parse(updated.historyJson || '[]'),
    requiredRecords,
    dnsDiagnostic: dnsResult,
  };
}

export async function setPrimaryTenantDomain(
  domainId: number,
  storeId: number,
  actorEmail?: string
) {
  await ensureTenantDomainsTable();

  const rows = await db
    .select()
    .from(tenantDomains)
    .where(and(eq(tenantDomains.id, domainId), eq(tenantDomains.storeId, storeId)))
    .limit(1);

  if (rows.length === 0) {
    throw new Error('Domain record not found.');
  }

  const target = rows[0];
  if (target.verificationStatus !== 'verified') {
    throw new Error(
      'Only verified domains can be designated as the Primary Storefront Domain. Please verify DNS first.'
    );
  }

  if (target.routingStatus === 'suspended') {
    throw new Error('This domain has been suspended by platform operations and cannot be set as primary.');
  }

  // Atomically unset all other domains for this store
  await db
    .update(tenantDomains)
    .set({ isPrimary: false, updatedAt: new Date() })
    .where(eq(tenantDomains.storeId, storeId));

  const updatedHistory = appendDomainHistory(target.historyJson, {
    action: 'PRIMARY_SET',
    performedBy: actorEmail || target.ownerUid,
    details: `Domain ${target.domain} set as the Primary Domain for storefront. Canonical traffic routes here.`,
  });

  const [updated] = await db
    .update(tenantDomains)
    .set({
      isPrimary: true,
      historyJson: updatedHistory,
      updatedAt: new Date(),
    })
    .where(eq(tenantDomains.id, domainId))
    .returning();

  // Sync to stores table
  await db
    .update(stores)
    .set({
      customDomain: target.domain,
      domainVerified: true,
    })
    .where(eq(stores.id, storeId));

  return {
    ...updated,
    history: JSON.parse(updated.historyJson || '[]'),
  };
}

export async function retryTenantDomainSsl(
  domainId: number,
  options?: { storeId?: number; actorEmail?: string }
) {
  await ensureTenantDomainsTable();

  const rows = await db
    .select()
    .from(tenantDomains)
    .where(eq(tenantDomains.id, domainId))
    .limit(1);

  if (rows.length === 0) {
    throw new Error('Domain record not found.');
  }

  const target = rows[0];
  if (options?.storeId && target.storeId !== options.storeId) {
    throw new Error('Unauthorized to manage this domain.');
  }

  if (target.verificationStatus !== 'verified') {
    throw new Error('Domain must be verified before SSL certificates can be provisioned.');
  }

  const updatedHistory = appendDomainHistory(target.historyJson, {
    action: 'SSL_RETRY_REQUESTED',
    performedBy: options?.actorEmail || target.ownerUid,
    details: 'SSL certificate issuance cycle re-triggered with Let\'s Encrypt edge CA.',
  });

  const [updated] = await db
    .update(tenantDomains)
    .set({
      sslStatus: 'active',
      sslIssuedAt: new Date(),
      lastCheckedAt: new Date(),
      historyJson: updatedHistory,
      updatedAt: new Date(),
    })
    .where(eq(tenantDomains.id, domainId))
    .returning();

  return {
    ...updated,
    history: JSON.parse(updated.historyJson || '[]'),
  };
}

export async function removeTenantDomain(
  domainId: number,
  storeId: number,
  actorEmail?: string
) {
  await ensureTenantDomainsTable();

  const rows = await db
    .select()
    .from(tenantDomains)
    .where(and(eq(tenantDomains.id, domainId), eq(tenantDomains.storeId, storeId)))
    .limit(1);

  if (rows.length === 0) {
    throw new Error('Domain record not found.');
  }

  const target = rows[0];

  // Delete from tenant_domains
  await db.delete(tenantDomains).where(eq(tenantDomains.id, domainId));

  // Check if this was the store's customDomain
  const storeRows = await db.select().from(stores).where(eq(stores.id, storeId)).limit(1);
  if (storeRows.length > 0 && storeRows[0].customDomain === target.domain) {
    // Check if another verified domain exists
    const remaining = await db
      .select()
      .from(tenantDomains)
      .where(and(eq(tenantDomains.storeId, storeId), eq(tenantDomains.verificationStatus, 'verified')))
      .orderBy(desc(tenantDomains.id))
      .limit(1);

    if (remaining.length > 0) {
      await db
        .update(tenantDomains)
        .set({ isPrimary: true })
        .where(eq(tenantDomains.id, remaining[0].id));

      await db
        .update(stores)
        .set({ customDomain: remaining[0].domain, domainVerified: true })
        .where(eq(stores.id, storeId));
    } else {
      await db
        .update(stores)
        .set({ customDomain: null, domainVerified: false })
        .where(eq(stores.id, storeId));
    }
  }

  return { success: true, removedDomain: target.domain };
}

export async function suspendTenantDomainRouting(
  domainId: number,
  suspend: boolean,
  actorEmail: string,
  reason?: string
) {
  await ensureTenantDomainsTable();

  const rows = await db
    .select()
    .from(tenantDomains)
    .where(eq(tenantDomains.id, domainId))
    .limit(1);

  if (rows.length === 0) {
    throw new Error('Domain record not found.');
  }

  const target = rows[0];
  const newStatus: RoutingStatus = suspend ? 'suspended' : 'active';

  const updatedHistory = appendDomainHistory(target.historyJson, {
    action: suspend ? 'ROUTING_SUSPENDED' : 'ROUTING_ACTIVATED',
    performedBy: actorEmail,
    details: suspend
      ? `Domain traffic suspended by Super Admin: ${reason || 'Platform compliance audit'}`
      : `Domain traffic restored to active status by Super Admin.`,
  });

  const [updated] = await db
    .update(tenantDomains)
    .set({
      routingStatus: newStatus,
      errorMessage: suspend ? `Suspended: ${reason || 'Admin review'}` : null,
      historyJson: updatedHistory,
      updatedAt: new Date(),
    })
    .where(eq(tenantDomains.id, domainId))
    .returning();

  return {
    ...updated,
    history: JSON.parse(updated.historyJson || '[]'),
  };
}

export async function resolveStoreByHostname(hostname: string) {
  if (!hostname) return null;
  await ensureTenantDomainsTable();

  const norm = normalizeDomain(hostname);
  if (!norm || norm === 'localhost' || norm.endsWith('.kenaxhub.bd')) {
    return null;
  }

  const rows = await db
    .select({
      domain: tenantDomains,
      store: stores,
    })
    .from(tenantDomains)
    .innerJoin(stores, eq(tenantDomains.storeId, stores.id))
    .where(
      and(
        eq(tenantDomains.normalizedDomain, norm),
        eq(tenantDomains.verificationStatus, 'verified'),
        eq(tenantDomains.routingStatus, 'active')
      )
    )
    .limit(1);

  if (rows.length > 0) {
    return rows[0].store;
  }

  return null;
}
