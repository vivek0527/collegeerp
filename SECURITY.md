# Security

## Reporting vulnerabilities

Use GitHub private vulnerability reporting if enabled, or contact the repository owner privately. Do not post credentials, personal data or exploit details in public issues.

## Development safeguards

- Keep credentials and signing secrets in environment variables or a managed secret store.
- Use synthetic student and financial records for development and demonstrations.
- Enforce authentication, role authorization and college ownership on the server for every protected request.
- Validate inputs and avoid logging passwords, tokens or personal information.
- Review dependency advisories, run lint and build checks, and test access-control boundaries before release.
- Scan staged changes and repository history for secrets. Ignore rules alone do not protect previously tracked files.

## Credential exposure

If a credential is exposed, revoke or rotate it immediately, investigate access, and coordinate any necessary history cleanup with repository collaborators. Do not rely on deleting the current file alone.

## Audit status

These guidelines describe expected practices, not a certification that the implementation has been audited.
