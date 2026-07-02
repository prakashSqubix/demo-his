import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next'; // Import useTranslation
import { ArrowLeft, FileText, Shield, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import logoImage from '@/assets/logo.svg';

export default function TermsAndConditions() {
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
                            <FileText className="h-8 w-8 text-primary" />
                        </div>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                        Terms and Conditions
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
                            <Scale className="h-6 w-6 text-primary" />
                            <h2 className="text-2xl font-bold m-0">1. Introduction</h2>
                        </div>
                        <p className="text-muted-foreground leading-relaxed">
                            Welcome to SQUBIX Hospital Management Information System (HMIS). These Terms and Conditions ("Terms") govern your use of our healthcare management platform. By accessing or using our services, you agree to be bound by these Terms.
                        </p>
                        <p className="text-muted-foreground leading-relaxed">
                            SQUBIX HMIS is a comprehensive healthcare management solution designed to streamline hospital operations, patient care, and administrative workflows. Our platform is intended for use by authorized healthcare professionals and administrative staff only.
                        </p>
                    </section>

                    {/* Acceptance of Terms */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">2. Acceptance of Terms</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            By creating an account or accessing the SQUBIX HMIS platform, you acknowledge that you have read, understood, and agree to be bound by these Terms and our Privacy Policy. If you do not agree to these Terms, you must not access or use our services.
                        </p>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                            <li>You must be at least 18 years of age to use this platform</li>
                            <li>You must be an authorized employee or contractor of a healthcare facility</li>
                            <li>You must have the necessary permissions and credentials to access patient data</li>
                        </ul>
                    </section>

                    {/* User Accounts and Security */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <div className="flex items-center gap-3 mb-4">
                            <Shield className="h-6 w-6 text-primary" />
                            <h2 className="text-2xl font-bold m-0">3. User Accounts and Security</h2>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-lg font-semibold mb-2">3.1 Account Creation</h3>
                                <p className="text-muted-foreground leading-relaxed">
                                    User accounts are created by system administrators. You are responsible for maintaining the confidentiality of your login credentials and for all activities that occur under your account.
                                </p>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold mb-2">3.2 Account Security</h3>
                                <p className="text-muted-foreground leading-relaxed">
                                    You must immediately notify the system administrator if you suspect any unauthorized use of your account or any other breach of security. We cannot and will not be liable for any loss or damage arising from your failure to comply with this security obligation.
                                </p>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold mb-2">3.3 Password Requirements</h3>
                                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                                    <li>Passwords must meet minimum complexity requirements</li>
                                    <li>Passwords must be changed periodically as per organizational policy</li>
                                    <li>Sharing of credentials is strictly prohibited</li>
                                    <li>Multi-factor authentication may be required for certain roles</li>
                                </ul>
                            </div>
                        </div>
                    </section>

                    {/* Permitted Use */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">4. Permitted Use</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            The SQUBIX HMIS platform is provided exclusively for legitimate healthcare and administrative purposes. You agree to use the platform only for:
                        </p>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                            <li>Patient registration and record management</li>
                            <li>Appointment scheduling and management</li>
                            <li>Electronic medical records (EMR) documentation</li>
                            <li>Billing and financial operations</li>
                            <li>Administrative and reporting functions</li>
                            <li>Other authorized healthcare-related activities</li>
                        </ul>
                    </section>

                    {/* Prohibited Activities */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">5. Prohibited Activities</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            You agree not to engage in any of the following prohibited activities:
                        </p>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                            <li>Accessing patient data without proper authorization or legitimate purpose</li>
                            <li>Sharing, copying, or distributing patient information in violation of HIPAA or other privacy regulations</li>
                            <li>Attempting to gain unauthorized access to any portion of the platform</li>
                            <li>Interfering with or disrupting the platform's operation</li>
                            <li>Using the platform for any illegal or unauthorized purpose</li>
                            <li>Reverse engineering, decompiling, or attempting to extract source code</li>
                            <li>Bypassing any security measures or access controls</li>
                        </ul>
                    </section>

                    {/* Data Privacy and HIPAA Compliance */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card bg-primary/5 ring-1 ring-primary/10">
                        <h2 className="text-2xl font-bold">6. Data Privacy and HIPAA Compliance</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            SQUBIX HMIS is designed to comply with healthcare privacy regulations including HIPAA (Health Insurance Portability and Accountability Act) and other applicable laws.
                        </p>
                        <div className="space-y-3">
                            <p className="text-muted-foreground leading-relaxed font-medium">
                                As a user, you acknowledge and agree to:
                            </p>
                            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                                <li>Access patient data only when necessary for legitimate treatment, payment, or healthcare operations</li>
                                <li>Maintain the confidentiality of all protected health information (PHI)</li>
                                <li>Follow all organizational policies regarding data privacy and security</li>
                                <li>Report any suspected privacy breaches immediately</li>
                                <li>Complete required HIPAA training as mandated by your organization</li>
                            </ul>
                        </div>
                    </section>

                    {/* Audit Logs and Monitoring */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">7. Audit Logs and Monitoring</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            All user activities within the SQUBIX HMIS platform are logged and monitored for security, compliance, and quality assurance purposes. This includes but is not limited to:
                        </p>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                            <li>User login and logout activities</li>
                            <li>Patient record access and modifications</li>
                            <li>Data exports and printing</li>
                            <li>Administrative actions</li>
                            <li>System configuration changes</li>
                        </ul>
                        <p className="text-muted-foreground leading-relaxed mt-4">
                            These audit logs may be reviewed by authorized personnel and may be used as evidence in investigations of security incidents or policy violations.
                        </p>
                    </section>

                    {/* Intellectual Property */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">8. Intellectual Property</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            The SQUBIX HMIS platform, including all software, documentation, content, and trademarks, is the exclusive property of Squbix Digital Private Limited. All rights are reserved.
                        </p>
                        <p className="text-muted-foreground leading-relaxed">
                            Your use of the platform does not grant you any ownership rights to the software or content. You may not copy, modify, distribute, sell, or lease any part of the platform without express written permission.
                        </p>
                    </section>

                    {/* Service Availability */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">9. Service Availability</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            While we strive to provide continuous access to the SQUBIX HMIS platform, we do not guarantee uninterrupted service. The platform may be unavailable due to:
                        </p>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                            <li>Scheduled maintenance and updates</li>
                            <li>Emergency repairs or security patches</li>
                            <li>Network or infrastructure failures</li>
                            <li>Force majeure events</li>
                        </ul>
                        <p className="text-muted-foreground leading-relaxed mt-4">
                            We will make reasonable efforts to provide advance notice of scheduled downtime when possible.
                        </p>
                    </section>

                    {/* Limitation of Liability */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">10. Limitation of Liability</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            To the maximum extent permitted by law, Squbix Digital Private Limited shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenues, whether incurred directly or indirectly, or any loss of data, use, goodwill, or other intangible losses resulting from:
                        </p>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                            <li>Your use or inability to use the platform</li>
                            <li>Any unauthorized access to or use of our servers and/or any personal information stored therein</li>
                            <li>Any interruption or cessation of transmission to or from the platform</li>
                            <li>Any bugs, viruses, or similar that may be transmitted through the platform by any third party</li>
                        </ul>
                    </section>

                    {/* Modifications to Terms */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">11. Modifications to Terms</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            We reserve the right to modify these Terms at any time. Updated Terms will be posted on this page with a revised "Last Updated" date. Your continued use of the platform after any changes constitute acceptance of the new Terms.
                        </p>
                        <p className="text-muted-foreground leading-relaxed">
                            We recommend that you review these Terms periodically to stay informed of any updates.
                        </p>
                    </section>

                    {/* Termination */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">12. Termination</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            We reserve the right to suspend or terminate your access to the platform at any time, with or without cause, with or without notice. Reasons for termination may include but are not limited to:
                        </p>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                            <li>Violation of these Terms</li>
                            <li>Breach of security or privacy policies</li>
                            <li>Termination of employment with the healthcare facility</li>
                            <li>Suspicious or fraudulent activity</li>
                            <li>Request from your organization's administrator</li>
                        </ul>
                    </section>

                    {/* Governing Law */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card">
                        <h2 className="text-2xl font-bold">13. Governing Law</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            These Terms shall be governed by and construed in accordance with the laws of India. Any disputes arising under or in connection with these Terms shall be subject to the exclusive jurisdiction of the courts located in Bangalore, Karnataka, India.
                        </p>
                    </section>

                    {/* Contact Information */}
                    <section className="space-y-4 p-6 rounded-xl border bg-card bg-accent/5">
                        <h2 className="text-2xl font-bold">14. Contact Information</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            If you have any questions about these Terms, please contact:
                        </p>
                        <div className="space-y-2 text-muted-foreground pl-4">
                            <p className="font-medium">Squbix Digital Private Limited</p>
                            <p>Email: support@squbix.com</p>
                            <p>Website: www.squbix.com</p>
                        </div>
                    </section>

                    {/* Acknowledgment */}
                    <section className="mt-8 p-6 rounded-xl border-2 border-primary/20 bg-primary/5">
                        <p className="text-sm text-muted-foreground text-center">
                            By using the SQUBIX HMIS platform, you acknowledge that you have read and understood these Terms and Conditions and agree to be bound by them.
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
