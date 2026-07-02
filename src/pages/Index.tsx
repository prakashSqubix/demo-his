import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Shield, Users, FileText, ArrowRight, Activity, Globe, Lock, CheckCircle, Mail, MapPin, Sparkles, Mic, Pill, Calendar, Stethoscope, Download, Languages } from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import logoImage from '@/assets/logo.svg';
import brochurePdf from '@/assets/AI CMS.pdf';
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const FeatureCard = ({ icon: Icon, title, description, delay }: { icon: any, title: string, description: string, delay: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay }}
    className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-300 group"
  >
    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary group-hover:scale-110 transition-transform">
      <Icon className="h-6 w-6" />
    </div>
    <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
    <p className="text-slate-600 leading-relaxed">{description}</p>
  </motion.div>
);

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { t, i18n } = useTranslation();
  const targetRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start start", "end start"],
  });

  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.5], [1, 0.8]);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 overflow-x-hidden selection:bg-primary/20">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-200/50">
        <div className="container mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary/5 p-2 rounded-lg">
              <img src={logoImage} alt="Squbix Logo" className="h-6 w-6" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">{t('nav.brand')}</span>
          </div>
          <div className="flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Languages className="h-5 w-5 text-slate-600" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => changeLanguage('en')}>
                  English
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => changeLanguage('hi')}>
                  हिंदी (Hindi)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => changeLanguage('or')}>
                  ଓଡ଼ିଆ (Odia)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="ghost"
              className="text-slate-600 hover:text-primary hover:bg-primary/5 hidden sm:flex"
              onClick={() => navigate(isAuthenticated ? "/home" : "/auth")}
            >
              {isAuthenticated ? t('nav.dashboard') : t('nav.signIn')}
            </Button>
            {!isAuthenticated && (
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg shadow-primary/20 rounded-full px-6"
                  onClick={() => navigate("/auth")}
                >
                  {t('nav.partner')}
                </Button>
              </motion.div>
            )}
            {isAuthenticated && (
              <Button
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg shadow-primary/20 rounded-full px-6"
                onClick={() => navigate("/home")}
              >
                {t('nav.enterApp')}
              </Button>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative min-h-[90vh] flex items-center pt-20 overflow-hidden" ref={targetRef}>
        {/* Background Elements */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-white to-indigo-50/30 z-10" />
          <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
        </div>

        <motion.div style={{ opacity, scale }} className="container mx-auto px-4 relative z-20 grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-center lg:text-left max-w-3xl mx-auto lg:mx-0">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200 shadow-sm text-slate-600 text-sm font-medium mb-8"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
              </span>
              {t('hero.readyBadge')}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-8 leading-[1.1] text-slate-900"
            >
              <span className="block">{t('hero.titlePrefix')}</span>
              <span className="block text-primary">{t('hero.titleSuffix')}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-xl text-slate-600 mb-10 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-light"
            >
              {t('hero.description')}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start flex-wrap"
            >
              <Button
                size="lg"
                className="h-14 px-8 text-lg rounded-full bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20 transition-all hover:scale-105"
                onClick={() => document.getElementById('contact-section')?.scrollIntoView({ behavior: 'smooth' })}
              >
                {t('hero.ctaCollaborate')}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-14 px-8 text-lg rounded-full bg-white border-slate-200 hover:bg-slate-50 text-slate-900 transition-all hover:scale-105"
                onClick={() => navigate(isAuthenticated ? "/home" : "/auth")}
              >
                {t('hero.ctaDemo')}
              </Button>
              <a
                href={brochurePdf}
                download="Squbix_AI_CMS_Brochure.pdf"
                className="inline-flex items-center justify-center h-14 px-8 text-lg font-medium rounded-full bg-white border border-slate-200 text-slate-900 hover:bg-slate-50 transition-all hover:scale-105"
              >
                <Download className="mr-2 h-5 w-5" />
                {t('hero.brochure')}
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1, duration: 1 }}
              className="mt-12 flex items-center justify-center lg:justify-start gap-8 text-slate-500 text-sm font-medium"
            >
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" /> {t('hero.status.prototype')}
              </div>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-primary" /> {t('hero.status.secure')}
              </div>
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" /> {t('hero.status.active')}
              </div>
            </motion.div>
          </div>

          {/* Right side floating elements animation */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="hidden lg:block relative perspective-1000"
          >
            {/* Abstract Dashboard Composition - Light Theme */}
            <div className="relative z-10 bg-white/80 backdrop-blur-xl border border-slate-200/50 rounded-2xl p-6 shadow-2xl transform rotate-y-[-10deg] rotate-x-[5deg] hover:rotate-y-0 hover:rotate-x-0 transition-transform duration-700 ease-out group">
              <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-4">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-slate-200" />
                  <div className="w-3 h-3 rounded-full bg-slate-200" />
                  <div className="w-3 h-3 rounded-full bg-slate-200" />
                </div>
                <div className="flex gap-2">
                  <div className="h-2 w-20 bg-slate-100 rounded-full" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 mb-2">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="h-2 w-16 bg-blue-200/50 rounded-full mb-2" />
                  <div className="h-6 w-12 bg-blue-200/50 rounded-full" />
                </div>
                <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-2">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="h-2 w-16 bg-emerald-200/50 rounded-full mb-2" />
                  <div className="h-6 w-12 bg-emerald-200/50 rounded-full" />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-1 h-24 bg-slate-50 rounded-xl border border-slate-100 p-4 space-y-2">
                    <div className="h-2 w-full bg-slate-200 rounded-full" />
                    <div className="h-2 w-2/3 bg-slate-200 rounded-full" />
                    <div className="h-10 w-full bg-slate-100 rounded mt-2" />
                  </div>
                  <div className="flex-1 h-24 bg-slate-50 rounded-xl border border-slate-100 p-4 space-y-2">
                    <div className="h-2 w-full bg-slate-200 rounded-full" />
                    <div className="h-2 w-2/3 bg-slate-200 rounded-full" />
                    <div className="h-10 w-full bg-slate-100 rounded mt-2" />
                  </div>
                </div>
                <div className="h-32 bg-slate-50/50 rounded-xl border border-slate-100 p-4 flex items-end justify-between gap-2">
                  {[40, 70, 45, 90, 60, 80, 50].map((h, i) => (
                    <div key={i} className="w-full bg-primary/20 rounded-t-sm relative group-hover:bg-primary/40 transition-colors duration-500" style={{ height: `${h}%` }}>
                      <div className="absolute top-0 w-full h-1 bg-primary/50" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Floating Elements - Light Theme */}
            <motion.div
              animate={{ y: [0, -15, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-6 -right-6 bg-white p-4 rounded-xl shadow-xl z-20 border border-slate-100"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('hero.floating.systemStatus')}</p>
                  <p className="font-bold text-slate-900">{t('hero.floating.prototypeValidated')}</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [0, 15, 0], x: [0, -5, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              className="absolute -bottom-10 -left-10 bg-white p-4 rounded-xl shadow-xl z-20 border border-slate-100"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-slate-100">
                  <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t('hero.floating.earlyAccess')}</p>
                  <p className="font-bold text-slate-900">{t('hero.floating.openForPartners')}</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Scroll Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, y: [0, 10, 0] }}
          transition={{ duration: 2, delay: 1.5, repeat: Infinity }}
          className="absolute bottom-10 left-1/2 transform -translate-x-1/2 z-20 text-slate-400"
        >
          <div className="w-6 h-10 border-2 border-slate-300 rounded-full flex justify-center p-1">
            <div className="w-1 h-3 bg-slate-400 rounded-full" />
          </div>
        </motion.div>
      </div>

      {/* Features Section */}
      <div className="py-24 bg-white relative z-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16 max-w-3xl mx-auto">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl md:text-4xl font-bold text-slate-900 mb-6"
            >
              {t('features.title_line1')} <br />
              <span className="text-primary">{t('features.title_line2')}</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-lg text-slate-600"
            >
              {t('features.description')}
            </motion.p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard
              icon={Shield}
              title={t('features.cards.security.title')}
              description={t('features.cards.security.description')}
              delay={0}
            />
            <FeatureCard
              icon={Globe}
              title={t('features.cards.multiFacility.title')}
              description={t('features.cards.multiFacility.description')}
              delay={0.1}
            />
            <FeatureCard
              icon={FileText}
              title={t('features.cards.documentation.title')}
              description={t('features.cards.documentation.description')}
              delay={0.2}
            />
            <FeatureCard
              icon={Activity}
              title={t('features.cards.analytics.title')}
              description={t('features.cards.analytics.description')}
              delay={0.3}
            />
            <FeatureCard
              icon={Users}
              title={t('features.cards.portal.title')}
              description={t('features.cards.portal.description')}
              delay={0.4}
            />
            <FeatureCard
              icon={Lock}
              title={t('features.cards.fhir.title')}
              description={t('features.cards.fhir.description')}
              delay={0.5}
            />
          </div>
        </div>
      </div>

      {/* AI Features Section */}
      <div className="py-24 bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/20 via-slate-900/0 to-slate-900/0 opacity-50" />

        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16 max-w-3xl mx-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary-foreground text-xs font-bold mb-4 border border-primary/20"
            >
              <Sparkles className="w-3 h-3" /> {t('ai.badge')}
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl md:text-5xl font-bold mb-6"
            >
              {t('ai.title')}
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-lg text-slate-400"
            >
              {t('ai.description')}
            </motion.p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            {[
              {
                icon: Mic,
                title: t('ai.cards.emr.title'),
                desc: t('ai.cards.emr.description'),
                color: "text-blue-400",
                bg: "bg-blue-400/10"
              },
              {
                icon: Pill,
                title: t('ai.cards.druvi.title'),
                desc: t('ai.cards.druvi.description'),
                color: "text-emerald-400",
                bg: "bg-emerald-400/10"
              },
              {
                icon: Calendar,
                title: t('ai.cards.booking.title'),
                desc: t('ai.cards.booking.description'),
                color: "text-purple-400",
                bg: "bg-purple-400/10"
              },
              {
                icon: Stethoscope,
                title: t('ai.cards.dosage.title'),
                desc: t('ai.cards.dosage.description'),
                color: "text-orange-400",
                bg: "bg-orange-400/10"
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex items-start gap-4 p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
              >
                <div className={`p-3 rounded-xl ${feature.bg} ${feature.color}`}>
                  <feature.icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2 text-white">{feature.title}</h3>
                  <p className="text-slate-400 leading-relaxed text-sm">{feature.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA & Contact Section */}
      <div id="contact-section" className="py-24 relative overflow-hidden bg-slate-50">
        <div className="absolute inset-0 bg-primary/5" />

        <div className="container mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* CTA */}
            <div className="text-left">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-3xl md:text-4xl font-bold text-slate-900 mb-6"
              >
                {t('contact.title')}
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="text-lg text-slate-600 mb-8 max-w-xl"
              >
                {t('contact.description')}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="flex flex-col sm:flex-row gap-4"
              >
                <Button size="lg" className="h-12 px-8 text-base shadow-xl shadow-primary/20 hover:scale-105 transition-transform" onClick={() => window.location.href = 'mailto:support@squbix.com'}>
                  <Mail className="mr-2 h-4 w-4" />
                  {t('contact.support')}
                </Button>
                <Button size="lg" variant="outline" className="h-12 px-8 text-base bg-white border-slate-200 hover:bg-slate-50 hover:scale-105 transition-transform" onClick={() => window.open('https://squbix.com', '_blank')}>
                  <Globe className="mr-2 h-4 w-4" />
                  {t('contact.website')}
                </Button>
              </motion.div>
            </div>

            {/* Contact Details Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-2xl p-8 shadow-xl border border-slate-100"
            >
              <h3 className="text-xl font-bold text-slate-900 mb-6">{t('contact.getInTouch')}</h3>
              <div className="space-y-6">
                <a href="https://maps.app.goo.gl/LJ2oosC4dEjLayA68" target="_blank" rel="noopener noreferrer" className="flex items-start gap-4 group p-4 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="bg-primary/10 p-3 rounded-lg text-primary group-hover:scale-110 transition-transform">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 mb-1">{t('contact.office.title')}</p>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Squbix Digital<br />
                      {t('contact.office.directions')}
                    </p>
                  </div>
                </a>

                <a href="mailto:support@squbix.com" className="flex items-start gap-4 group p-4 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="bg-primary/10 p-3 rounded-lg text-primary group-hover:scale-110 transition-transform">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 mb-1">{t('contact.email.title')}</p>
                    <p className="text-slate-600 text-sm">support@squbix.com</p>
                  </div>
                </a>

                <a href="https://squbix.com" target="_blank" rel="noopener noreferrer" className="flex items-start gap-4 group p-4 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="bg-primary/10 p-3 rounded-lg text-primary group-hover:scale-110 transition-transform">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 mb-1">{t('contact.web.title')}</p>
                    <p className="text-slate-600 text-sm">www.squbix.com</p>
                  </div>
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-200 bg-white">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center text-sm text-slate-500 gap-6">
            <div className="flex items-center gap-2">
              <img src={logoImage} alt="Logo" className="h-6 w-6 opacity-70 grayscale" />
              <p>{t('footer.rights', { year: new Date().getFullYear() })}</p>
            </div>

            <div className="flex gap-8">
              <a href="#" className="hover:text-primary transition-colors">{t('footer.privacy')}</a>
              <a href="#" className="hover:text-primary transition-colors">{t('footer.terms')}</a>
              <a href="mailto:support@squbix.com" className="hover:text-primary transition-colors">{t('footer.support')}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
