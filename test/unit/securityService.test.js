import assert from 'node:assert/strict';
import {
  __reset, __seed, __get, __collection
} from '../helpers/mocks/firestore.mjs';
import { __setCurrentUser } from '../helpers/mocks/auth.mjs';
import {
  callSetPin, callVerifyPin, getSecurityConfig, updateSecurityPreference
} from '../../src/services/securityService.js';

const uid = 'uid-a';

describe('securityService — PIN lifecycle (mock DB + real bcrypt)', () => {
  beforeEach(() => {
    __reset();
    __setCurrentUser({ uid });
    // The config doc is created at signup (see authService.signUp); callSetPin
    // updates it, so seed it like a real signed-up user would have.
    __seed(`userSecurityConfig/${uid}`, { pinHash: null, failedPinAttempts: [], autoLockMinutes: 10 });
  });

  it('callSetPin validates PIN format and stores a bcrypt hash', async () => {
    await callSetPin('1234');
    const config = __get(`userSecurityConfig/${uid}`);
    assert.ok(config.pinHash);
    assert.notEqual(config.pinHash, '1234'); // hashed, never plaintext
    assert.match(config.pinHash, /^\$2[aby]\$/); // bcrypt hash format
    assert.deepEqual(config.failedPinAttempts, []);
  });

  it('callSetPin rejects non-4-digit PINs with a typed error', async () => {
    for (const bad of ['123', '12345', '', null, 1234]) {
      await assert.rejects(() => callSetPin(bad), (err) => {
        assert.equal(err.code, 'security/invalid-pin');
        return true;
      });
    }
  });

  it('callSetPin requires login', async () => {
    __setCurrentUser(null);
    await assert.rejects(() => callSetPin('1234'), /Must be logged in/);
  });

  it('callVerifyPin accepts the right PIN and clears failures', async () => {
    await callSetPin('1234');
    const r = await callVerifyPin('1234');
    assert.deepEqual(r, { success: true });
    const config = __get(`userSecurityConfig/${uid}`);
    assert.deepEqual(config.failedPinAttempts, []);
    // successful verify writes an audit entry
    assert.ok(__collection('auditLogs').some(a => a.eventType === 'pin_verify_success'));
  });

  it('callVerifyPin rejects a wrong PIN and records the attempt', async () => {
    await callSetPin('1234');
    const r = await callVerifyPin('9999');
    assert.equal(r.success, false);
    assert.equal(r.attemptsRemaining, 4);
    const config = __get(`userSecurityConfig/${uid}`);
    assert.equal(config.failedPinAttempts.length, 1);
    assert.ok(__collection('auditLogs').some(a => a.eventType === 'pin_verify_fail'));
  });

  it('callVerifyPin locks out after 5 failed attempts within the window', async () => {
    await callSetPin('1234');
    for (let i = 0; i < 5; i++) {
      await callVerifyPin('9999');
    }
    await assert.rejects(() => callVerifyPin('1234'), (err) => {
      assert.equal(err.code, 'security/too-many-attempts');
      return true;
    });
  });

  it('callVerifyPin reports no-pin when no hash exists', async () => {
    __seed(`userSecurityConfig/${uid}`, { pinHash: null });
    await assert.rejects(() => callVerifyPin('1234'), (err) => {
      assert.equal(err.code, 'security/no-pin');
      return true;
    });
  });

  it('callVerifyPin requires login', async () => {
    __setCurrentUser(null);
    await assert.rejects(() => callVerifyPin('1234'), /Must be logged in/);
  });

  it('getSecurityConfig returns config or null', async () => {
    __seed(`userSecurityConfig/${uid}`, { autoLockMinutes: 10 });
    const c = await getSecurityConfig(uid);
    assert.equal(c.autoLockMinutes, 10);
    assert.equal(await getSecurityConfig('missing'), null);
  });

  it('updateSecurityPreference merges preferences', async () => {
    __seed(`userSecurityConfig/${uid}`, { autoLockMinutes: 10 });
    await updateSecurityPreference(uid, { isWatermarkEnabled: false });
    const c = __get(`userSecurityConfig/${uid}`);
    assert.equal(c.autoLockMinutes, 10);
    assert.equal(c.isWatermarkEnabled, false);
  });
});
