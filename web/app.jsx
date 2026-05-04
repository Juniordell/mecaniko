/* App — calm SaaS site flow */

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "heroVariant": "pergunta",
  "density": "default",
  "showROI": true,
  "showIndustries": true,
  "showIntegrations": true,
  "showTestimonials": true,
  "showSecurity": true,
  "showFAQ": true
}/*EDITMODE-END*/;

const App = () => {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);

  React.useEffect(() => {
    document.body.dataset.density = tweaks.density;
  }, [tweaks.density]);

  return (
    <>
      <Nav />
      <Hero variant={tweaks.heroVariant} />
      <Pressure />
      <DashboardSection />
      <Pillars />
      <Features />
      <OSFlow />
      <HowItWorks />
      {tweaks.showIndustries && <Industries />}
      {tweaks.showIntegrations && <Integrations />}
      {tweaks.showTestimonials && <Testimonials />}
      {tweaks.showROI && <ROICalculator />}
      <Pricing />
      {tweaks.showSecurity && <Security />}
      {tweaks.showFAQ && <FAQ />}
      <Waitlist />
      <Footer />

      <TweaksPanel title="Tweaks">
        <TweakSection title="Hero">
          <TweakSelect
            label="Variante do hero"
            value={tweaks.heroVariant}
            onChange={(v) => setTweak('heroVariant', v)}
            options={[
              { value: 'pergunta', label: 'Padrão (recomendado)' },
              { value: 'promessa', label: 'Promessa direta' },
              { value: 'numero', label: 'Resultado em destaque' },
            ]}
          />
        </TweakSection>

        <TweakSection title="Layout">
          <TweakRadio
            label="Densidade"
            value={tweaks.density}
            onChange={(v) => setTweak('density', v)}
            options={[
              { value: 'compact', label: 'Compacto' },
              { value: 'default', label: 'Padrão' },
              { value: 'spacious', label: 'Amplo' },
            ]}
          />
        </TweakSection>

        <TweakSection title="Seções">
          <TweakToggle label="Indústrias" value={tweaks.showIndustries} onChange={(v) => setTweak('showIndustries', v)} />
          <TweakToggle label="Integrações" value={tweaks.showIntegrations} onChange={(v) => setTweak('showIntegrations', v)} />
          <TweakToggle label="Depoimentos" value={tweaks.showTestimonials} onChange={(v) => setTweak('showTestimonials', v)} />
          <TweakToggle label="Calculadora ROI" value={tweaks.showROI} onChange={(v) => setTweak('showROI', v)} />
          <TweakToggle label="Segurança" value={tweaks.showSecurity} onChange={(v) => setTweak('showSecurity', v)} />
          <TweakToggle label="FAQ" value={tweaks.showFAQ} onChange={(v) => setTweak('showFAQ', v)} />
        </TweakSection>
      </TweaksPanel>
    </>
  );
};

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
