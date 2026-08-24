import assert from 'node:assert/strict';
import { maskDomain, maskEmail, maskApiKey } from '../../src/utils/securityUtils.js';

describe('securityUtils — maskDomain', () => {
  it('returns the domain unchanged when privacy is off', () => {
    assert.equal(maskDomain('techcorp.com', false), 'techcorp.com');
    assert.equal(maskDomain('techcorp.com', undefined), 'techcorp.com');
  });

  it('masks the name keeping the extension when privacy is on', () => {
    assert.equal(maskDomain('techcorp.com', true), 't••••••••.com');
    assert.equal(maskDomain('www.techcorp.co.uk', true), 'w••••••••.techcorp.co.uk');
  });

  it('handles missing input', () => {
    assert.equal(maskDomain('', true), '');
    assert.equal(maskDomain(null, true), null);
  });

  it('single-part input falls back to a generic mask', () => {
    assert.equal(maskDomain('techcorp', true), '••••••••.com');
  });
});

describe('securityUtils — maskEmail', () => {
  it('returns the email unchanged when privacy is off', () => {
    assert.equal(maskEmail('utsav.ojha@tnai.os', false), 'utsav.ojha@tnai.os');
  });

  it('masks local part keeping first + last chars and domain', () => {
    assert.equal(maskEmail('utsav.ojha@tnai.os', true), 'u••••a@tnai.os');
  });

  it('keeps first char only for short locals', () => {
    assert.equal(maskEmail('ab@x.com', true), 'a••••@x.com');
  });

  it('malformed email falls back to a generic mask', () => {
    assert.equal(maskEmail('not-an-email', true), '••••••••@••••.com');
  });

  it('handles missing input', () => {
    assert.equal(maskEmail('', true), '');
    assert.equal(maskEmail(null, true), null);
  });
});

describe('securityUtils — maskApiKey', () => {
  it('returns the key unchanged when privacy is off', () => {
    assert.equal(maskApiKey('abc12345', false), 'abc12345');
  });

  it('masks long keys keeping head + tail when privacy is on', () => {
    assert.equal(maskApiKey('gsc-oauth-service-account', true), 'gsc-••••••••••••unt');
  });

  it('short keys become a generic mask', () => {
    assert.equal(maskApiKey('abcdef', true), '••••••••');
  });

  it('handles missing input', () => {
    assert.equal(maskApiKey('', true), '');
    assert.equal(maskApiKey(null, true), null);
  });
});
