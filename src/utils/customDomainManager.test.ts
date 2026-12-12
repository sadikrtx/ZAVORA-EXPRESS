import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeDomain,
  validateDomainName,
  generateVerificationToken,
  getRequiredDnsRecords,
  appendDomainHistory,
  verifyDomainDns,
  KENAX_EDGE_CNAME,
  KENAX_EDGE_IP,
} from './customDomainManager';

test('normalizeDomain strips protocols, paths, ports, query strings, and downcases', () => {
  assert.equal(normalizeDomain('https://MyStore.com/'), 'mystore.com');
  assert.equal(normalizeDomain('http://SHOP.example.com/products/123?ref=ad#hero'), 'shop.example.com');
  assert.equal(normalizeDomain('  my-brand.com:3000  '), 'my-brand.com');
  assert.equal(normalizeDomain('https://www.teststore.com.bd/'), 'www.teststore.com.bd');
});

test('validateDomainName classifies root, www, and subdomains correctly', () => {
  const root = validateDomainName('urbanattire.com');
  assert.equal(root.isValid, true);
  assert.equal(root.domainType, 'root');
  assert.equal(root.apexDomain, 'urbanattire.com');

  const www = validateDomainName('https://www.urbanattire.com');
  assert.equal(www.isValid, true);
  assert.equal(www.domainType, 'www');
  assert.equal(www.apexDomain, 'urbanattire.com');

  const sub = validateDomainName('shop.urbanattire.com');
  assert.equal(sub.isValid, true);
  assert.equal(sub.domainType, 'subdomain');
  assert.equal(sub.apexDomain, 'urbanattire.com');

  const bdRoot = validateDomainName('fashionhub.com.bd');
  assert.equal(bdRoot.isValid, true);
  assert.equal(bdRoot.domainType, 'root');
  assert.equal(bdRoot.apexDomain, 'fashionhub.com.bd');
});

test('validateDomainName rejects invalid names and internal platform domains', () => {
  const empty = validateDomainName('');
  assert.equal(empty.isValid, false);

  const invalidSyntax = validateDomainName('not a domain');
  assert.equal(invalidSyntax.isValid, false);

  const internalDomain = validateDomainName('myreseller.kenaxhub.bd');
  assert.equal(internalDomain.isValid, false);
  assert.match(internalDomain.error || '', /Platform subdomains/);
});

test('generateVerificationToken creates distinct 32-character tokens with prefix', () => {
  const token1 = generateVerificationToken();
  const token2 = generateVerificationToken();
  assert.match(token1, /^kx_verif_[a-z0-9]{24}$/);
  assert.notEqual(token1, token2);
});

test('getRequiredDnsRecords produces TXT and routing records', () => {
  const token = 'kx_verif_1234567890abcdef12345678';

  // Subdomain: TXT + CNAME
  const subRecords = getRequiredDnsRecords('shop.mystore.com', token, 'subdomain');
  assert.equal(subRecords.length, 2);
  assert.equal(subRecords[0].type, 'TXT');
  assert.equal(subRecords[0].name, '_kenax-challenge.shop.mystore.com');
  assert.equal(subRecords[0].value, `kenax-domain-verification=${token}`);
  assert.equal(subRecords[1].type, 'CNAME');
  assert.equal(subRecords[1].name, 'shop.mystore.com');
  assert.equal(subRecords[1].value, KENAX_EDGE_CNAME);

  // Root domain: TXT + A + www CNAME
  const rootRecords = getRequiredDnsRecords('mystore.com', token, 'root');
  assert.equal(rootRecords.length, 3);
  assert.equal(rootRecords[0].type, 'TXT');
  assert.equal(rootRecords[1].type, 'A');
  assert.equal(rootRecords[1].value, KENAX_EDGE_IP);
  assert.equal(rootRecords[2].type, 'CNAME');
  assert.equal(rootRecords[2].name, 'www.mystore.com');
});

test('appendDomainHistory manages chronological audit entries', () => {
  const initial = appendDomainHistory(null, {
    action: 'DOMAIN_ADDED',
    performedBy: 'Reseller Admin',
    details: 'Domain shop.test.com connected to store #1',
  });
  const parsed1 = JSON.parse(initial);
  assert.equal(parsed1.length, 1);
  assert.equal(parsed1[0].action, 'DOMAIN_ADDED');

  const second = appendDomainHistory(initial, {
    action: 'VERIFICATION_PASSED',
    performedBy: 'Automated DNS Engine',
    details: 'TXT record verified successfully',
  });
  const parsed2 = JSON.parse(second);
  assert.equal(parsed2.length, 2);
  assert.equal(parsed2[0].action, 'VERIFICATION_PASSED');
});

test('verifyDomainDns resolves matching TXT record and returns configured status', async () => {
  const fakeToken = 'kx_verif_mocked_token_xyz';
  const mockResolver: any = {
    resolveTxt: async (host: string) => {
      if (host.includes('_kenax-challenge')) {
        return [[`kenax-domain-verification=${fakeToken}`]];
      }
      return [];
    },
    resolveCname: async () => [KENAX_EDGE_CNAME],
    resolve4: async () => [KENAX_EDGE_IP],
  };

  const result = await verifyDomainDns('shop.brand.com', fakeToken, 'subdomain', {
    timeoutMs: 1000,
    dnsResolver: mockResolver,
  });

  assert.equal(result.verified, true);
  assert.equal(result.dnsStatus, 'configured');
  assert.equal(result.txtVerified, true);
  assert.equal(result.routingConfigured, true);
});

test('verifyDomainDns flags pending when TXT record is not found', async () => {
  const fakeToken = 'kx_verif_mocked_token_xyz';
  const mockResolver: any = {
    resolveTxt: async () => {
      throw new Error('ENOTFOUND');
    },
    resolveCname: async () => {
      throw new Error('ENOTFOUND');
    },
    resolve4: async () => {
      throw new Error('ENOTFOUND');
    },
  };

  const result = await verifyDomainDns('shop.brand.com', fakeToken, 'subdomain', {
    timeoutMs: 1000,
    dnsResolver: mockResolver,
  });

  assert.equal(result.verified, false);
  assert.equal(result.dnsStatus, 'pending');
  assert.equal(result.txtVerified, false);
});
