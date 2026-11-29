import { LegalPage } from './LegalPage'

export function PrivacyScreen() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="29 November 2026"
      intro="This policy explains what personal information SMARTBIZ stores, why we use it, how long we keep it, and the choices available to you."
      sections={[
        {
          heading: '1. Information we collect',
          paragraphs: [
            'We store your account details (name, email address, phone number), the businesses you belong to, and the records you enter such as products, customers, sales, expenses and audit events. Technical data such as IP address and user agent is recorded with security-relevant audit events.',
            'SMARTBIZ does not collect payment card details because no payment provider is integrated in this release.',
          ],
        },
        {
          heading: '2. Why we use it (legal basis)',
          paragraphs: [
            'Account and business data is processed to provide the service you requested (performance of a contract). Audit and security data is processed to protect the service and to meet legal and accounting obligations (legitimate interests and legal compliance).',
            'We do not sell personal information or use it for third-party advertising.',
          ],
        },
        {
          heading: '3. Retention',
          paragraphs: [
            'Your profile is retained while your account is active. Financial records and audit logs are retained for the period required by applicable accounting and tax rules, even if your profile is later anonymised.',
            'Operational logs are rotated and retained for a limited window on the hosting environment.',
          ],
        },
        {
          heading: '4. Your choices',
          paragraphs: [
            'You can download a machine-readable copy of your profile, memberships, settings, subscriptions and related audit events from Settings using “Download my data”.',
            'You can request anonymisation from Settings. This replaces your identifying profile details with de-identified values, revokes all active sessions and passwords, and keeps audit and financial records intact as required by law.',
          ],
        },
        {
          heading: '5. Offline data and security',
          paragraphs: [
            'Offline mode caches business data on your device so you can work without a connection. Signing out or anonymising your account clears locally cached business data where the browser allows it.',
            'Access tokens are scoped to your account and expire automatically. Use a unique password and protect the device you use for SMARTBIZ.',
          ],
        },
        {
          heading: '6. Contact',
          paragraphs: [
            'For privacy questions or requests that cannot be completed in Settings, contact your service administrator. We will verify your identity before acting on any request.',
          ],
        },
      ]}
    />
  )
}
