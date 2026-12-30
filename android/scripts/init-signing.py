#!/usr/bin/env python3
"""Create the permanent local release identity once. Never print its password."""
import os
from pathlib import Path
import secrets
import subprocess

signing = Path(__file__).resolve().parent.parent / '.signing'
signing.mkdir(mode=0o700, exist_ok=True)
key = signing / 'release.jks'
props = signing / 'release.properties'
if key.exists() or props.exists():
    raise SystemExit('Signing files already exist. Restore both from backup if either is missing.')
password = secrets.token_urlsafe(32)
props.write_text(f'storePassword={password}\n')
props.chmod(0o600)
env = dict(os.environ, EGE_SIGNING_PASSWORD=password)
try:
    subprocess.run(['keytool', '-genkeypair', '-keystore', str(key), '-storetype', 'JKS',
        '-alias', 'ege-solver', '-keyalg', 'RSA', '-keysize', '3072', '-validity', '10000',
        '-storepass:env', 'EGE_SIGNING_PASSWORD', '-keypass:env', 'EGE_SIGNING_PASSWORD',
        '-dname', 'CN=EGE Solver, OU=Android, O=EGE Solver, C=RU'], env=env, check=True)
    key.chmod(0o600)
except BaseException:
    props.unlink(missing_ok=True)
    key.unlink(missing_ok=True)
    raise
print('Release identity created. Back up android/.signing privately; it is required for all updates.')
