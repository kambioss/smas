'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Building2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/context';

const components = [
  {
    icon: BookOpen,
    titleKey: 'components.knowledge.title',
    descriptionKey: 'components.knowledge.description',
    featuresKey: 'components.knowledge.features',
    href: '/components/knowledge',
    color: 'from-smas-deep-blue to-smas-aqua',
  },
  {
    icon: Building2,
    titleKey: 'components.governance.title',
    descriptionKey: 'components.governance.description',
    featuresKey: 'components.governance.features',
    href: '/components/governance',
    color: 'from-smas-aqua to-smas-soft-green',
  },
  {
    icon: Users,
    titleKey: 'components.capacity.title',
    descriptionKey: 'components.capacity.description',
    featuresKey: 'components.capacity.features',
    href: '/components/capacity',
    color: 'from-smas-soft-green to-smas-earth-brown',
  },
];

export default function Components() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="components"
      ref={sectionRef}
      className="w-full py-20 md:py-28 bg-white"
    >
      <div className="section-padding">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div
            className={`inline-flex items-center gap-2 mb-4 transition-all duration-1000 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <span className="w-8 h-0.5 bg-smas-deep-blue" />
            <span className="text-smas-deep-blue text-sm font-semibold uppercase tracking-wider">
              {t('components.label')}
            </span>
            <span className="w-8 h-0.5 bg-smas-deep-blue" />
          </div>
          
          <h2
            className={`font-montserrat font-bold text-2xl sm:text-3xl md:text-4xl text-smas-charcoal leading-tight mb-4 transition-all duration-1000 delay-200 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            {t('components.title')}{' '}
            <span className="text-smas-deep-blue">{t('components.titleHighlight')}</span>
          </h2>
          
          <p
            className={`text-smas-charcoal/70 leading-relaxed transition-all duration-1000 delay-400 ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            {t('components.subtitle')}
          </p>
        </div>

        {/* Components Grid */}
        <div className="grid md:grid-cols-3 gap-8">
          {components.map((component, index) => (
            <div
              key={index}
              className={`group bg-white rounded-2xl shadow-lg overflow-hidden border border-smas-sand-beige/50 transition-all duration-1000 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
              style={{ transitionDelay: `${600 + index * 200}ms` }}
            >
              {/* Header Gradient */}
              <div className={`h-2 bg-gradient-to-r ${component.color}`} />
              
              <div className="p-6">
                {/* Icon */}
                <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${component.color} flex items-center justify-center mb-6 shadow-lg`}>
                  <component.icon className="w-8 h-8 text-white" />
                </div>

                {/* Title */}
                <h3 className="font-montserrat font-bold text-xl text-smas-charcoal mb-3">
                  {t(component.titleKey)}
                </h3>

                {/* Description */}
                <p className="text-smas-charcoal/70 mb-6 leading-relaxed">
                  {t(component.descriptionKey)}
                </p>

                {/* Features */}
                <ul className="space-y-2 mb-6">
                  {[0, 1, 2, 3].map((i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-smas-charcoal/60">
                      <span className="w-1.5 h-1.5 bg-smas-aqua rounded-full" />
                      {/* Get feature from the features array */}
                      {t(`${component.featuresKey}.${i}`)}
                    </li>
                  ))}
                </ul>

                {/* Link */}
                <Link href={component.href}>
                  <Button
                    variant="outline"
                    className="w-full group-hover:bg-smas-deep-blue group-hover:text-white group-hover:border-smas-deep-blue transition-all duration-300"
                  >
                    {t('components.learnMore')}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
