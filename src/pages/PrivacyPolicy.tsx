import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next'; // Import useTranslation
import { ArrowLeft, Shield, Lock, Eye, Database, Users, Bell, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import logoImage from '@/assets/logo.svg';

export default function PrivacyPolicy() {
    const { t } = useTranslation(); // Destructure t
    return (
        <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
            {/* Header */}
            <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="container flex h-16 items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-primary/10 p-2 rounded-lg ring-1 ring-primary/20">
                            <img src={logoImage} alt="Logo" className="h-6 w-6" />
                        </div>
                        <span className="text-lg font-bold tracking-tight">SQUBIX HMIS</span>
                    </div>
                    <Link to="/auth">
                        <Button variant="ghost" size="sm" className="gap-2">
                            <ArrowLeft className="h-4 w-4" />
                            {t('auth.backToSignIn')}
                        </Button>
                    </Link>
                </div>
            </header>

            {/* Hero Section */}
            <div className="border-b bg-gradient-to-br from-primary/5 via-primary/10 to-background">
                <div className="container py-16 space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-3 rounded-xl bg-primary/10 ring-1 ring-primary/20">
                            <Shield className="h-8 w-8 text-primary" />
                        </div>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                        Privacy Policy
                    </h1>
                    <p className="text-lg text-muted-foreground max-w-2xl">
                        Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                </div>
            </div>

            {/* Content */}
            <div className="container py-12 max-w-4xl">
                <div className="prose prose-slate dark:prose-invert max-w-none space-y-8">

                    {/* Introduction */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <div className="flex items-center gap-3 mb-4">
                            <Shield className="h-6 w-6 text-primary" />
                            <h2 className="text-2xl font-bold m-0">1. Introduction</h2>
                        </div>
                        <p className="text-muted-foreground leading-relaxed">
                            At Squbix Digital Private Limited, we are committed to protecting the privacy and security of all information processed through our Hospital Management Information System (HMIS). This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use the SQUBIX HMIS platform. It also outlines your rights regarding your data, including how to access, update, and request the deletion of your personal information.
                        </p>
                        <p className="text-muted-foreground leading-relaxed">
                            This policy applies to all users of the platform, including healthcare providers, administrative staff, and other authorized personnel. We handle sensitive health information with the highest level of care and in compliance with applicable privacy laws and regulations.
                        </p>
                    </section>

                    {/* Information We Collect */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <div className="flex items-center gap-3 mb-4">
                            <Database className="h-6 w-6 text-primary" />
                            <h2 className="text-2xl font-bold m-0">2. Information We Collect</h2>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <h3 className="text-lg font-semibold mb-2">2.1 Patient Information</h3>
                                <p className="text-muted-foreground leading-relaxed">
                                    The platform processes Protected Health Information (PHI) including but not limited to:
                                </p>
                                <ul className="list-disc pl-6 space-y-2 text-muted-foreground mt-2">
                                    <li>Personal identifiers (name, date of birth, address, contact information)</li>
                                    <li>Medical records and health history</li>
                                    <li>Diagnostic information and test results</li>
                                    <li>Treatment plans and prescriptions</li>
                                    <li>Billing and insurance information</li>
                                    <li>Appointment and visit records</li>
                                </ul>
                            </div>

                            <div>
                                <h3 className="text-lg font-semibold mb-2">2.2 User Information</h3>
                                <p className="text-muted-foreground leading-relaxed">
                                    We collect information about healthcare professionals and staff using the platform:
                                </p>
                                <ul className="list-disc pl-6 space-y-2 text-muted-foreground mt-2">
                                    <li>Account credentials (username, email, encrypted passwords)</li>
                                    <li>Professional details (role, department, specialization)</li>
                                    <li>Employment information</li>
                                    <li>Contact information</li>
                                </ul>
                            </div>

                            <div>
                                <h3 className="text-lg font-semibold mb-2">2.3 Usage Data</h3>
                                <p className="text-muted-foreground leading-relaxed">
                                    We automatically collect certain information when you use the platform:
                                </p>
                                <ul className="list-disc pl-6 space-y-2 text-muted-foreground mt-2">
                                    <li>Login and access logs</li>
                                    <li>IP addresses and device information</li>
                                    <li>Actions performed within the system</li>
                                    <li>Timestamps of activities</li>
                                    <li>Browser type and operating system</li>
                                </ul>
                            </div>
                        </div>
                    </section>

                    {/* How We Use Information */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <div className="flex items-center gap-3 mb-4">
                            <Eye className="h-6 w-6 text-primary" />
                            <h2 className="text-2xl font-bold m-0">3. How We Use Information</h2>
                        </div>

                        <p className="text-muted-foreground leading-relaxed">
                            We use the collected information for the following purposes:
                        </p>

                        <div className="space-y-3">
                            <div className="pl-4 border-l-2 border-primary/30">
                                <h4 className="font-semibold mb-1">Treatment, Payment, and Healthcare Operations (TPO)</h4>
                                <ul className="list-disc pl-6 space-y-1 text-muted-foreground text-sm">
                                    <li>Providing and coordinating patient care</li>
                                    <li>Processing billing and insurance claims</li>
                                    <li>Managing appointments and schedules</li>
                                    <li>Maintaining medical records</li>
                                </ul>
                            </div>

                            <div className="pl-4 border-l-2 border-primary/30">
                                <h4 className="font-semibold mb-1">Platform Operations and Security</h4>
                                <ul className="list-disc pl-6 space-y-1 text-muted-foreground text-sm">
                                    <li>Authenticating users and managing access control</li>
                                    <li>Monitoring system security and detecting unauthorized access</li>
                                    <li>Maintaining audit trails for compliance</li>
                                    <li>Improving platform performance and reliability</li>
                                </ul>
                            </div>

                            <div className="pl-4 border-l-2 border-primary/30">
                                <h4 className="font-semibold mb-1">Compliance and Legal Obligations</h4>
                                <ul className="list-disc pl-6 space-y-1 text-muted-foreground text-sm">
                                    <li>Complying with HIPAA and other healthcare regulations</li>
                                    <li>Responding to legal requests and court orders</li>
                                    <li>Conducting internal audits and quality assurance</li>
                                    <li>Reporting as required by law</li>
                                </ul>
                            </div>
                        </div>
                    </section>

                    {/* HIPAA Compliance */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card bg-primary/5 ring-1 ring-primary/10">
                        <div className="flex items-center gap-3 mb-4">
                            <Lock className="h-6 w-6 text-primary" />
                            <h2 className="text-2xl font-bold m-0">4. HIPAA Compliance</h2>
                        </div>

                        <p className="text-muted-foreground leading-relaxed">
                            SQUBIX HMIS is designed to be HIPAA compliant and follows the Privacy Rule, Security Rule, and Breach Notification Rule requirements:
                        </p>

                        <div className="space-y-3">
                            <div>
                                <h3 className="text-lg font-semibold mb-2">4.1 Administrative Safeguards</h3>
                                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                                    <li>Role-based access control (RBAC) system</li>
                                    <li>Regular security risk assessments</li>
                                    <li>Workforce training on privacy and security</li>
                                    <li>Incident response and breach notification procedures</li>
                                </ul>
                            </div>

                            <div>
                                <h3 className="text-lg font-semibold mb-2">4.2 Technical Safeguards</h3>
                                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                                    <li>End-to-end encryption for data in transit and at rest</li>
                                    <li>Multi-factor authentication options</li>
                                    <li>Automatic session timeout and logout</li>
                                    <li>Comprehensive audit logging</li>
                                    <li>Regular security patches and updates</li>
                                </ul>
                            </div>

                            <div>
                                <h3 className="text-lg font-semibold mb-2">4.3 Physical Safeguards</h3>
                                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                                    <li>Secure cloud infrastructure with certified data centers</li>
                                    <li>Facility access controls and monitoring</li>
                                    <li>Workstation and device security policies</li>
                                    <li>Secure backup and disaster recovery systems</li>
                                </ul>
                            </div>
                        </div>
                    </section>

                    {/* Information Sharing */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <div className="flex items-center gap-3 mb-4">
                            <Users className="h-6 w-6 text-primary" />
                            <h2 className="text-2xl font-bold m-0">5. Information Sharing and Disclosure</h2>
                        </div>

                        <p className="text-muted-foreground leading-relaxed">
                            We do not sell, rent, or trade patient or user information. We may share information only in the following circumstances:
                        </p>

                        <div className="space-y-3">
                            <div className="p-4 rounded-lg bg-muted/50">
                                <h4 className="font-semibold mb-2">Within Your Healthcare Organization</h4>
                                <p className="text-sm text-muted-foreground">
                                    Information is shared among authorized personnel within your healthcare facility for treatment, payment, and healthcare operations purposes.
                                </p>
                            </div>

                            <div className="p-4 rounded-lg bg-muted/50">
                                <h4 className="font-semibold mb-2">Business Associates</h4>
                                <p className="text-sm text-muted-foreground">
                                    We may share information with third-party service providers who assist in platform operations, subject to Business Associate Agreements (BAAs) that ensure HIPAA compliance.
                                </p>
                            </div>

                            <div className="p-4 rounded-lg bg-muted/50">
                                <h4 className="font-semibold mb-2">Legal Requirements</h4>
                                <p className="text-sm text-muted-foreground">
                                    We may disclose information when required by law, court order, or legal process, or to protect the rights, property, or safety of our users or others.
                                </p>
                            </div>

                            <div className="p-4 rounded-lg bg-muted/50">
                                <h4 className="font-semibold mb-2">With Patient Consent</h4>
                                <p className="text-sm text-muted-foreground">
                                    We may share patient information with their explicit authorization or as permitted under applicable healthcare privacy laws.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Data Security */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <div className="flex items-center gap-3 mb-4">
                            <Lock className="h-6 w-6 text-primary" />
                            <h2 className="text-2xl font-bold m-0">6. Data Security</h2>
                        </div>

                        <p className="text-muted-foreground leading-relaxed">
                            We implement industry-standard security measures to protect your information:
                        </p>

                        <div className="grid gap-3 mt-4">
                            <div className="p-4 rounded-lg border bg-accent/5">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="h-2 w-2 rounded-full bg-primary"></div>
                                    <h4 className="font-semibold">Encryption</h4>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    AES-256 encryption for data at rest and TLS 1.3 for data in transit
                                </p>
                            </div>

                            <div className="p-4 rounded-lg border bg-accent/5">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="h-2 w-2 rounded-full bg-primary"></div>
                                    <h4 className="font-semibold">Access Controls</h4>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Role-based permissions, principle of least privilege, and regular access reviews
                                </p>
                            </div>

                            <div className="p-4 rounded-lg border bg-accent/5">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="h-2 w-2 rounded-full bg-primary"></div>
                                    <h4 className="font-semibold">Monitoring</h4>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    24/7 security monitoring, intrusion detection, and incident response
                                </p>
                            </div>

                            <div className="p-4 rounded-lg border bg-accent/5">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="h-2 w-2 rounded-full bg-primary"></div>
                                    <h4 className="font-semibold">Backup and Recovery</h4>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Regular encrypted backups with tested disaster recovery procedures
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900">
                            <p className="text-sm text-yellow-800 dark:text-yellow-200">
                                <strong>Important:</strong> While we implement robust security measures, no system is completely secure. Please follow your organization's security policies and report any suspicious activity immediately.
                            </p>
                        </div>
                    </section>

                    {/* Data Retention and Deletion */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">7. Data Retention and Deletion</h2>

                        <div className="space-y-4">
                            <div>
                                <h3 className="text-lg font-semibold mb-2">7.1 Retention Periods</h3>
                                <p className="text-muted-foreground leading-relaxed">
                                    We store your information for as long as your account is active or as needed to provide you with the services on the SQUBIX HMIS platform. We retain information in accordance with:
                                </p>
                                <ul className="list-disc pl-6 space-y-2 text-muted-foreground mt-2">
                                    <li>Applicable healthcare regulations and medical record retention requirements</li>
                                    <li>Your organization's data retention policies</li>
                                    <li>Legal and regulatory obligations</li>
                                    <li>Legitimate business purposes</li>
                                </ul>
                                <p className="text-muted-foreground leading-relaxed mt-3">
                                    Patient medical records are typically retained for a minimum period as required by state and federal regulations, often ranging from 7 to 10 years after the last patient encounter, or longer for minors.
                                </p>
                            </div>

                            <div>
                                <h3 className="text-lg font-semibold mb-2">7.2 Data Deletion</h3>
                                <p className="text-muted-foreground leading-relaxed">
                                    You have the right to request the deletion of your personal data. The process for deletion depends on your role:
                                </p>
                                <ul className="list-disc pl-6 space-y-2 text-muted-foreground mt-2">
                                    <li><strong>Platform Users:</strong> To request account and data deletion, please contact our Privacy Officer at <span className="font-medium text-foreground">support@squbix.com</span>. We will process your request within 30 days.</li>
                                    <li><strong>Patients:</strong> Since patient records are managed by healthcare providers, patients must contact their respective healthcare facility or hospital to request deletion or restriction of their medical records.</li>
                                </ul>
                                <p className="text-muted-foreground leading-relaxed mt-3">
                                    Please note that we may be required to retain certain information to comply with legal obligations (such as medical record retention laws), resolve disputes, or enforce our agreements.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* User Rights */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">8. Your Rights</h2>

                        <div className="space-y-4">
                            <p className="text-muted-foreground leading-relaxed">
                                Depending on your jurisdiction and role, you may have the following rights:
                            </p>

                            <div className="space-y-3">
                                <div className="p-4 rounded-lg bg-muted/30">
                                    <h4 className="font-semibold mb-1">For Patients (through your healthcare provider)</h4>
                                    <ul className="list-disc pl-6 space-y-1 text-sm text-muted-foreground">
                                        <li>Right to access your medical records</li>
                                        <li>Right to request corrections to your information</li>
                                        <li>Right to request restrictions on certain uses and disclosures</li>
                                        <li>Right to receive an accounting of disclosures</li>
                                        <li>Right to request confidential communications</li>
                                    </ul>
                                </div>

                                <div className="p-4 rounded-lg bg-muted/30">
                                    <h4 className="font-semibold mb-1">For Platform Users</h4>
                                    <ul className="list-disc pl-6 space-y-1 text-sm text-muted-foreground">
                                        <li>Right to access your account information</li>
                                        <li>Right to update your professional details</li>
                                        <li>Right to report privacy concerns</li>
                                    </ul>
                                </div>
                            </div>

                            <p className="text-sm text-muted-foreground mt-4">
                                To exercise these rights, please contact your organization's Privacy Officer or Health Information Management department.
                            </p>
                        </div>
                    </section>

                    {/* Breach Notification */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <div className="flex items-center gap-3 mb-4">
                            <Bell className="h-6 w-6 text-primary" />
                            <h2 className="text-2xl font-bold m-0">9. Breach Notification</h2>
                        </div>

                        <p className="text-muted-foreground leading-relaxed">
                            In the event of a data breach involving unsecured protected health information, we will:
                        </p>

                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                            <li>Conduct a thorough investigation to assess the scope and impact</li>
                            <li>Notify affected healthcare organizations without unreasonable delay</li>
                            <li>Provide notification to affected individuals as required by law</li>
                            <li>Report to the Department of Health and Human Services (HHS) if applicable</li>
                            <li>Take immediate steps to mitigate harm and prevent future breaches</li>
                        </ul>

                        <div className="mt-4 p-4 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900">
                            <p className="text-sm text-red-800 dark:text-red-200">
                                <strong>Report Security Incidents:</strong> If you suspect a security breach or privacy violation, immediately contact your system administrator or privacy officer.
                            </p>
                        </div>
                    </section>

                    {/* International Data Transfers */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <div className="flex items-center gap-3 mb-4">
                            <Globe className="h-6 w-6 text-primary" />
                            <h2 className="text-2xl font-bold m-0">10. International Data Transfers</h2>
                        </div>

                        <p className="text-muted-foreground leading-relaxed">
                            Our servers are located in secure data centers. If your data is transferred internationally, we ensure appropriate safeguards are in place, including:
                        </p>

                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                            <li>Compliance with applicable data protection laws</li>
                            <li>Standard contractual clauses or other approved transfer mechanisms</li>
                            <li>Encryption of data during transfer</li>
                            <li>Ensuring recipient entities maintain adequate security measures</li>
                        </ul>
                    </section>

                    {/* Children's Privacy */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">11. Children's Privacy</h2>

                        <p className="text-muted-foreground leading-relaxed">
                            The SQUBIX HMIS platform is not intended for use by children under 18 for account creation. However, the platform does process pediatric patient records by authorized healthcare providers. Such records are subject to the same privacy protections as adult records, with additional safeguards as required by law.
                        </p>
                    </section>

                    {/* Changes to Privacy Policy */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">12. Changes to This Privacy Policy</h2>

                        <p className="text-muted-foreground leading-relaxed">
                            We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements, or other factors. We will notify you of any material changes by:
                        </p>

                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                            <li>Posting the updated policy on this page with a new "Last Updated" date</li>
                            <li>Sending notifications through the platform or email for significant changes</li>
                            <li>Requiring acknowledgment of updated terms upon next login for major changes</li>
                        </ul>

                        <p className="text-muted-foreground leading-relaxed mt-3">
                            We encourage you to review this Privacy Policy periodically to stay informed about how we protect your information.
                        </p>
                    </section>

                    {/* Contact Us */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card bg-accent/5">
                        <h2 className="text-2xl font-bold">13. Contact Information</h2>

                        <p className="text-muted-foreground leading-relaxed">
                            If you have questions or concerns about this Privacy Policy or our privacy practices, please contact:
                        </p>

                        <div className="space-y-3 mt-4">
                            <div className="p-4 rounded-lg bg-background border">
                                <h4 className="font-semibold mb-2">Privacy Officer</h4>
                                <div className="space-y-1 text-sm text-muted-foreground">
                                    <p>Squbix Digital Private Limited</p>
                                    <p>Email: privacy@squbix.com</p>
                                    <p>Phone: [Contact Number]</p>
                                    <p>Address: [Company Address]</p>
                                </div>
                            </div>

                            <div className="p-4 rounded-lg bg-background border">
                                <h4 className="font-semibold mb-2">For HIPAA-related Concerns</h4>
                                <p className="text-sm text-muted-foreground">
                                    You may also file a complaint with the U.S. Department of Health and Human Services Office for Civil Rights if you believe your privacy rights have been violated.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Acknowledgment */}
                    <section className="mt-8 p-6 rounded-xl border-2 border-primary/20 bg-primary/5">
                        <p className="text-sm text-muted-foreground text-center">
                            By using the SQUBIX HMIS platform, you acknowledge that you have read and understood this Privacy Policy and consent to the collection, use, and disclosure of your information as described herein.
                        </p>
                    </section>
                </div>
            </div>

            {/* Footer */}
            <footer className="border-t bg-muted/30 mt-16">
                <div className="container py-8 text-center text-sm text-muted-foreground">
                    <p>© {new Date().getFullYear()} Squbix Digital Private Limited. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}
