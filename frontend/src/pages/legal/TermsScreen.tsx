import { LegalPage } from './LegalPage'

export function TermsScreen() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="29 November 2026"
      intro="These terms govern your use of SMARTBIZ, a business management service provided by Ben Digital Solutions. By creating an account you confirm that you have read and accepted them."
      sections={[
        {
          heading: '1. Who may use SMARTBIZ',
          paragraphs: [
            'You must be at least 18 years old and authorised to act for the business whose records you enter. You are responsible for the accuracy of the information you record and for keeping your sign-in credentials secure.',
          ],
        },
        {
          heading: '2. Your account and business data',
          paragraphs: [
            'You retain ownership of the business information you enter. You grant SMARTBIZ a limited licence to store and process that information solely to provide the service, including offline synchronisation and reporting.',
            'You must not use SMARTBIZ to store unlawful content or to record transactions you are not authorised to record.',
          ],
        },
        {
          heading: '3. Plans and trials',
          paragraphs: [
            'New businesses start with a limited-time trial of the Starter plan. When the trial ends, business data entry is paused until the subscription is renewed by an administrator. Authentication, account settings and plan status remain available so you can review your options.',
            'SMARTBIZ does not process payments in this release. Plan changes are handled by your service administrator; no card details are collected in the application.',
          ],
        },
        {
          heading: '4. Availability and backups',
          paragraphs: [
            'We aim to keep the service available, but offline-first operation means some features work without a connection and queued changes sync when connectivity returns. You are responsible for maintaining your own exports and backups where required by your business policy.',
          ],
        },
        {
          heading: '5. Termination and legal records',
          paragraphs: [
            'You may request anonymisation of your user profile from Settings. Audit logs, sales, payments and other financial records are retained for legal and accounting purposes and are not deleted by an anonymisation request.',
            'We may suspend access for security reasons or breach of these terms, with notice where practicable.',
          ],
        },
        {
          heading: '6. Changes to these terms',
          paragraphs: [
            'We may update these terms as the service evolves. The date at the top of this page always shows the current version.',
          ],
        },
      ]}
    />
  )
}
