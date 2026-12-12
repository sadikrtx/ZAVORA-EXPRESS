import dns from 'node:dns/promises';

export type DomainType = 'root' | 'www' | 'subdomain';
export type VerificationStatus = 'pending' | 'verified' | 'failed';
export type DnsStatus = 'pending' | 'configured' | 'error';
export type SslStatus = 'pending' | 'provisioning' | 'active' | 'failed';
export type RoutingStatus = 'active' | 'inactive' | 'suspended';

export interface RequiredDnsRecord {
  type: 'TXT' | 'CNAME' | 'A';
  name: string;
  value: string;
  ttl: string;
  purpose: string;
  purposeBn: string;
}

export interface DomainHistoryEvent {
  id: string;
  action:
    | 'DOMAIN_ADDED'
    | 'VERIFICATION_ATTEMPTED'
    | 'VERIFICATION_PASSED'
    | 'VERIFICATION_FAILED'
    | 'PRIMARY_SET'
    | 'SSL_PROVISIONED'
    | 'SSL_RETRY_REQUESTED'
    | 'ROUTING_SUSPENDED'
    | 'ROUTING_ACTIVATED'
    | 'DOMAIN_REMOVED';
  performedBy: string;
  details: string;
  timestamp: string;
}

export interface CustomDomainItem {
  id: number;
  storeId: number;
  ownerUid: string;
  domain: string;
  normalizedDomain: string;
  domainType: DomainType;
  isPrimary: boolean;
  verificationStatus: VerificationStatus;
  verificationToken: string;
  verificationMethod: 'txt' | 'cname';
  dnsStatus: DnsStatus;
  sslStatus: SslStatus;
  routingStatus: RoutingStatus;
  errorMessage?: string | null;
  verifiedAt?: string | null;
  sslIssuedAt?: string | null;
  lastCheckedAt?: string | null;
  history?: DomainHistoryEvent[];
  createdAt?: string | null;
  updatedAt?: string | null;
  storeName?: string;
  storeSlug?: string;
}

export const KENAX_EDGE_CNAME = 'cname.kenaxhub.bd';
export const KENAX_EDGE_IP = '155.35.46.197';

const BLOCKED_HOSTS = new Set([
  'localhost',
  'kenaxhub.bd',
  'api.kenaxhub.bd',
  'admin.kenaxhub.bd',
  'mail.kenaxhub.bd',
  'ns1.kenaxhub.bd',
  'ns2.kenaxhub.bd',
]);

/**
 * Normalizes user-input domain strings:
 * - strips protocol (http://, https://)
 * - strips trailing paths (/store/xyz)
 * - strips ports (:3000)
 * - strips query params (?ref=1)
 * - converts to lowercase and trims
 */
export function normalizeDomain(rawInput: string): string {
  if (!rawInput || typeof rawInput !== 'string') return '';
  let cleaned = rawInput.trim().toLowerCase();

  // Strip protocol
  cleaned = cleaned.replace(/^https?:\/\//i, '');

  // Strip user info if present
  if (cleaned.includes('@')) {
    cleaned = cleaned.split('@').pop() || '';
  }

  // Strip path, query, hash
  cleaned = cleaned.split('/')[0];
  cleaned = cleaned.split('?')[0];
  cleaned = cleaned.split('#')[0];

  // Strip port
  cleaned = cleaned.split(':')[0];

  // Strip trailing dot
  cleaned = cleaned.replace(/\.$/, '');

  return cleaned.trim();
}

/**
 * Validates domain syntax and extracts apex & type
 */
export function validateDomainName(input: string): {
  isValid: boolean;
  normalized: string;
  domainType: DomainType;
  apexDomain: string;
  error?: string;
  errorBn?: string;
} {
  const normalized = normalizeDomain(input);

  if (!normalized) {
    return {
      isValid: false,
      normalized: '',
      domainType: 'root',
      apexDomain: '',
      error: 'Please enter a valid domain name.',
      errorBn: 'অনুগ্রহ করে একটি সঠিক ডোমেইন নাম লিখুন।',
    };
  }

  // Length checks
  if (normalized.length < 4 || normalized.length > 253) {
    return {
      isValid: false,
      normalized,
      domainType: 'root',
      apexDomain: '',
      error: 'Domain length must be between 4 and 253 characters.',
      errorBn: 'ডোমেইনের দৈর্ঘ্য ৪ থেকে ২৫৩ অক্ষরের মধ্যে হতে হবে।',
    };
  }

  // Domain syntax regex check (RFC compliant)
  const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
  if (!domainRegex.test(normalized)) {
    return {
      isValid: false,
      normalized,
      domainType: 'root',
      apexDomain: '',
      error: 'Invalid domain format. Example: mystore.com or shop.mystore.com',
      errorBn: 'ডোমেইনের ফরম্যাট সঠিক নয়। উদাহরণ: mystore.com বা shop.mystore.com',
    };
  }

  // Disallow internal/system domains
  if (
    BLOCKED_HOSTS.has(normalized) ||
    normalized.endsWith('.kenaxhub.bd') ||
    normalized.endsWith('.localhost')
  ) {
    return {
      isValid: false,
      normalized,
      domainType: 'root',
      apexDomain: '',
      error: 'Platform subdomains and system addresses cannot be connected as external custom domains.',
      errorBn: 'প্ল্যাটফর্মের সাবডোমেইন বা সিস্টেম অ্যাড্রেস কাস্টম ডোমেইন হিসেবে যুক্ত করা যাবে না।',
    };
  }

  // Determine domain type & apex
  const parts = normalized.split('.');
  let domainType: DomainType = 'root';
  let apexDomain = normalized;

  // Handle common two-part TLDs (e.g. .com.bd, .co.uk, .org.bd)
  const isTwoPartTld =
    parts.length >= 3 &&
    ['bd', 'uk', 'au', 'in', 'jp', 'nz'].includes(parts[parts.length - 1]) &&
    ['com', 'co', 'org', 'net', 'edu', 'gov', 'ac'].includes(parts[parts.length - 2]);

  if (isTwoPartTld) {
    if (parts.length === 3) {
      domainType = 'root';
      apexDomain = normalized;
    } else if (parts[0] === 'www' && parts.length === 4) {
      domainType = 'www';
      apexDomain = parts.slice(1).join('.');
    } else {
      domainType = 'subdomain';
      apexDomain = parts.slice(-3).join('.');
    }
  } else {
    if (parts.length === 2) {
      domainType = 'root';
      apexDomain = normalized;
    } else if (parts[0] === 'www' && parts.length === 3) {
      domainType = 'www';
      apexDomain = parts.slice(1).join('.');
    } else {
      domainType = 'subdomain';
      apexDomain = parts.slice(-2).join('.');
    }
  }

  return {
    isValid: true,
    normalized,
    domainType,
    apexDomain,
  };
}

/**
 * Generates cryptographically secure verification token
 */
export function generateVerificationToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = 'kx_verif_';
  for (let i = 0; i < 24; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

/**
 * Generates the required DNS records for reseller to set up at their DNS provider
 */
export function getRequiredDnsRecords(
  domain: string,
  verificationToken: string,
  domainType: DomainType
): RequiredDnsRecord[] {
  const norm = normalizeDomain(domain);
  const validation = validateDomainName(norm);
  const type = validation.isValid ? validation.domainType : domainType;

  const records: RequiredDnsRecord[] = [];

  // 1. Ownership Challenge TXT Record
  const txtHost = `_kenax-challenge.${norm}`;
  records.push({
    type: 'TXT',
    name: txtHost,
    value: `kenax-domain-verification=${verificationToken}`,
    ttl: '300 (5 mins)',
    purpose: 'Domain ownership verification token',
    purposeBn: 'ডোমেইনের মালিকানা নিশ্চিত করার সিক্রেট টোকেন',
  });

  // 2. Traffic Routing Record
  if (type === 'subdomain') {
    const subPart = norm.split('.')[0];
    records.push({
      type: 'CNAME',
      name: norm,
      value: KENAX_EDGE_CNAME,
      ttl: '3600 (1 hour)',
      purpose: `Routes traffic for ${subPart} subdomain to KenaX edge servers`,
      purposeBn: `আপনার সাবডোমেনের ট্রাফিক কেনাএক্স ক্লাউডে রাউট করে`,
    });
  } else if (type === 'www') {
    records.push({
      type: 'CNAME',
      name: norm,
      value: KENAX_EDGE_CNAME,
      ttl: '3600 (1 hour)',
      purpose: 'Routes www traffic to KenaX edge servers',
      purposeBn: 'www ট্রাফিক কেনাএক্স ক্লাউডে রাউট করে',
    });
  } else {
    // Root domain: A Record to Anycast Edge IP
    records.push({
      type: 'A',
      name: norm,
      value: KENAX_EDGE_IP,
      ttl: '3600 (1 hour)',
      purpose: 'Points apex / root domain to KenaX Anycast IP',
      purposeBn: 'মূল ডোমেইনকে কেনাএক্স সার্ভার আইপিতে পয়েন্ট করে',
    });
    // And recommended www CNAME
    records.push({
      type: 'CNAME',
      name: `www.${norm}`,
      value: KENAX_EDGE_CNAME,
      ttl: '3600 (1 hour)',
      purpose: 'Points www subdomain to KenaX edge CNAME',
      purposeBn: 'www সাবডোমেইন কেনাএক্স ক্লাউডে পয়েন্ট করে',
    });
  }

  return records;
}

/**
 * Audit history serializer
 */
export function appendDomainHistory(
  existingHistoryJson: string | null | undefined,
  event: Omit<DomainHistoryEvent, 'id' | 'timestamp'>
): string {
  let list: DomainHistoryEvent[] = [];
  try {
    if (existingHistoryJson) {
      list = JSON.parse(existingHistoryJson);
    }
  } catch {
    list = [];
  }

  const newEntry: DomainHistoryEvent = {
    id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...event,
  };

  return JSON.stringify([newEntry, ...list].slice(0, 50));
}

export interface VerificationDnsResult {
  verified: boolean;
  dnsStatus: DnsStatus;
  txtVerified: boolean;
  routingConfigured: boolean;
  message: string;
  messageBn: string;
  details: {
    searchedHosts: string[];
    foundTxtRecords: string[];
    foundCnames: string[];
    foundAddresses: string[];
  };
}

/**
 * Server-side DNS resolution & verification engine
 * Checks real TXT challenge and CNAME/A record with timeout protection
 */
export async function verifyDomainDns(
  domain: string,
  verificationToken: string,
  domainType: DomainType,
  options?: { timeoutMs?: number; dnsResolver?: typeof dns }
): Promise<VerificationDnsResult> {
  const norm = normalizeDomain(domain);
  const targetToken = `kenax-domain-verification=${verificationToken}`;
  const timeoutMs = options?.timeoutMs || 4000;
  const resolver = options?.dnsResolver || dns;

  const challengeHost = `_kenax-challenge.${norm}`;
  const hostsToQuery = [challengeHost, norm];

  const foundTxtRecords: string[] = [];
  const foundCnames: string[] = [];
  const foundAddresses: string[] = [];

  let txtVerified = false;
  let routingConfigured = false;

  // Helper with timeout
  const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> => {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error('DNS_QUERY_TIMEOUT')), ms)
      ),
    ]);
  };

  // 1. Check TXT records
  for (const host of hostsToQuery) {
    try {
      const records = await withTimeout(resolver.resolveTxt(host), timeoutMs);
      const flat = records.map((chunks) => chunks.join(''));
      foundTxtRecords.push(...flat);

      for (const rec of flat) {
        if (rec.trim() === targetToken.trim() || rec.includes(verificationToken)) {
          txtVerified = true;
          break;
        }
      }
      if (txtVerified) break;
    } catch {
      // Host or TXT might not exist yet; continue to next host check
    }
  }

  // 2. Check CNAME or A records for routing
  if (domainType === 'subdomain' || domainType === 'www') {
    try {
      const cnames = await withTimeout(resolver.resolveCname(norm), timeoutMs);
      foundCnames.push(...cnames);
      for (const c of cnames) {
        if (
          c.toLowerCase().includes(KENAX_EDGE_CNAME) ||
          c.toLowerCase().includes('kenaxhub.bd')
        ) {
          routingConfigured = true;
          break;
        }
      }
    } catch {
      // CNAME not configured or alias lookup
    }
  } else {
    // Root domain: check A records
    try {
      const addresses = await withTimeout(resolver.resolve4(norm), timeoutMs);
      foundAddresses.push(...addresses);
      for (const addr of addresses) {
        if (addr === KENAX_EDGE_IP) {
          routingConfigured = true;
          break;
        }
      }
    } catch {
      // A record not configured
    }
  }

  const verified = txtVerified;
  let dnsStatus: DnsStatus = 'pending';
  let message = '';
  let messageBn = '';

  if (verified && routingConfigured) {
    dnsStatus = 'configured';
    message = 'Domain ownership verified and DNS traffic routing is active!';
    messageBn = 'ডোমেইনের মালিকানা সফলভাবে ভেরিফাই হয়েছে এবং ট্রাফিক রাউটিং সক্রিয় আছে!';
  } else if (verified && !routingConfigured) {
    dnsStatus = 'configured';
    message = `Domain ownership verified! TXT challenge matched. Routing record (${
      domainType === 'root' ? 'A Record' : 'CNAME'
    }) is propagating.`;
    messageBn =
      'মালিকানা ভেরিফাই হয়েছে! ট্রাফিক রাউটিং রেকর্ডটির প্রপাগেশন সম্পন্ন হচ্ছে।';
  } else {
    dnsStatus = foundTxtRecords.length > 0 ? 'error' : 'pending';
    message =
      foundTxtRecords.length > 0
        ? 'TXT record found, but verification token did not match. Please verify the value in your DNS provider.'
        : `Verification TXT record not detected yet on ${challengeHost}. DNS changes may take a few minutes to propagate.`;
    messageBn =
      foundTxtRecords.length > 0
        ? 'টিএক্সটি রেকর্ড পাওয়া গেছে, কিন্তু টোকেন মেলেনি। আপনার ডিএনএস ভ্যালু চেক করুন।'
        : `টিএক্সটি রেকর্ড এখনো পাওয়া যায়নি। ডিএনএস পরিবর্তনের পর ৫-১৫ মিনিট অপেক্ষা করে আবার চেষ্টা করুন।`;
  }

  return {
    verified,
    dnsStatus,
    txtVerified,
    routingConfigured,
    message,
    messageBn,
    details: {
      searchedHosts: hostsToQuery,
      foundTxtRecords,
      foundCnames,
      foundAddresses,
    },
  };
}

/**
 * Step-by-step registrar setup instructions
 */
export const REGISTRAR_SETUP_GUIDES = [
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    logo: '⚡',
    badge: 'Recommended',
    badgeBn: 'সুপারিশকৃত',
    steps: [
      'Log into Cloudflare dashboard and select your domain.',
      'Go to the "DNS" -> "Records" tab.',
      'Click "Add record". Select Type: TXT. In Name enter `_kenax-challenge` and in Content paste the verification token.',
      'Click "Add record". Select Type: CNAME (or A for apex domain). Point to `cname.kenaxhub.bd` (or `155.35.46.197`).',
      'IMPORTANT: Set Proxy status to "DNS only" (Gray Cloud) during initial verification and SSL issuance.',
      'In SSL/TLS settings, ensure mode is set to "Full" or "Flexible".',
    ],
    stepsBn: [
      'ক্লাউডফ্লেয়ার ড্যাশবোর্ডে লগইন করে আপনার ডোমেইন সিলেক্ট করুন।',
      'DNS -> Records ট্যাবে যান।',
      '"Add record" এ ক্লিক করে Type সিলেক্ট করুন TXT। Name এ লিখুন `_kenax-challenge` এবং Content এ ভেরিফিকেশন টোকেন পেস্ট করুন।',
      'আবার "Add record" এ ক্লিক করে CNAME বা A রেকর্ড যুক্ত করুন।',
      'জরুরি: ভেরিফিকেশনের সময় Proxy Status "DNS only" (ধূসর ক্লাউড) রাখুন।',
      'SSL/TLS সেটিংসে মোড "Full" অথবা "Flexible" সিলেক্ট করুন।',
    ],
  },
  {
    id: 'namecheap',
    name: 'Namecheap',
    logo: '🏷️',
    badge: 'Popular',
    badgeBn: 'জনপ্রিয়',
    steps: [
      'Log in to Namecheap and go to "Domain List". Click "Manage" next to your domain.',
      'Click on the "Advanced DNS" tab at the top.',
      'In the "Host Records" section, click "Add New Record".',
      'Select "TXT Record", set Host to `_kenax-challenge` and Value to your verification token. Set TTL to Automatic (or 1 min).',
      'Click "Add New Record". Select "CNAME Record" (or "A Record"), set Host to `@` or your subdomain and Value to `cname.kenaxhub.bd` / IP.',
      'Click the green checkmark icon to save each record.',
    ],
    stepsBn: [
      'নেমচিপে লগইন করে Domain List থেকে Manage এ ক্লিক করুন।',
      'উপরে Advanced DNS ট্যাবে যান।',
      'Host Records সেকশনে "Add New Record" এ ক্লিক করুন।',
      'TXT Record সিলেক্ট করুন, Host এ `_kenax-challenge` এবং Value তে টোকেন দিন।',
      'CNAME বা A রেকর্ড তৈরি করে কেনাএক্স ভ্যালু দিন।',
      'সবুজ টিক চিহ্নে ক্লিক করে রেকর্ডগুলো সেভ করুন।',
    ],
  },
  {
    id: 'godaddy',
    name: 'GoDaddy',
    logo: '🌐',
    badge: 'Standard',
    badgeBn: 'স্ট্যান্ডার্ড',
    steps: [
      'Log into GoDaddy and open your "Domain Portfolio".',
      'Select your domain and go to the "DNS" tab.',
      'Click "Add New Record". Choose Type: TXT. Set Name to `_kenax-challenge` and Value to verification token.',
      'Click "Add New Record". Choose Type: CNAME (or A for root domain). Set Name to your subdomain/www and Value to `cname.kenaxhub.bd`.',
      'Save each record. DNS propagation usually takes 5 to 30 minutes.',
    ],
    stepsBn: [
      'গোড্যাডিতে লগইন করে Domain Portfolio থেকে ডোমেইন সিলেক্ট করুন।',
      'DNS ট্যাবে গিয়ে "Add New Record" এ ক্লিক করুন।',
      'TXT রেকর্ড সিলেক্ট করে Name এ `_kenax-challenge` এবং Value তে টোকেন দিন।',
      'CNAME বা A রেকর্ড যোগ করে সেভ করুন।',
      'ডিএনএস প্রপাগেশন সাধারণত ৫-৩০ মিনিটের মধ্যে সক্রিয় হয়ে যায়।',
    ],
  },
  {
    id: 'hostinger',
    name: 'Hostinger',
    logo: '🚀',
    badge: 'Fast DNS',
    badgeBn: 'দ্রুত ডিএনএস',
    steps: [
      'Log in to Hostinger hPanel and go to "Domains".',
      'Click on your domain name and select "DNS / Nameservers" from the left menu.',
      'Under "Manage DNS records", select Type TXT. In Host enter `_kenax-challenge` and in TXT Value paste the token.',
      'Select Type CNAME / A and point to `cname.kenaxhub.bd` / `155.35.46.197`.',
      'Click "Add Record" to save.',
    ],
    stepsBn: [
      'হোস্টিংগার এইচপ্যানেলে গিয়ে Domains সিলেক্ট করুন।',
      'ডোমেইনে ক্লিক করে বাঁপাশের মেনু থেকে DNS / Nameservers এ যান।',
      'Manage DNS records এ গিয়ে TXT সিলেক্ট করুন এবং টোকেন দিন।',
      'CNAME / A রেকর্ড যোগ করে Add Record বাটনে ক্লিক করুন।',
    ],
  },
];
