// ============================================================================
// CorecesCake - Footer Component
// ============================================================================

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cake, Truck, Shield, Heart, Facebook, Instagram, Twitter, Mail, MapPin, Phone, Clock } from 'lucide-react';
import { cn } from '@/utils';
import { toast } from '@/context';

const navigation = {
  customer: [
    { label: 'Home', href: '/' },
    { label: 'Catalog', href: '/catalog' },
    { label: 'Custom Cakes', href: '/custom-cake' },
    { label: 'My Orders', href: '/orders' },
    { label: 'Favorites', href: '/favorites' },
  ],
  support: [
    { label: 'Contact Us', href: '/contact' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Delivery Info', href: '/delivery' },
    { label: 'Pickup Locations', href: '/pickup' },
    { label: 'Returns & Refunds', href: '/returns' },
  ],
  company: [
    { label: 'About Us', href: '/about' },
    { label: 'Our Story', href: '/story' },
    { label: 'Careers', href: '/careers' },
    { label: 'Press', href: '/press' },
    { label: 'Sustainability', href: '/sustainability' },
  ],
  legal: [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
    { label: 'Cookie Policy', href: '/cookies' },
    { label: 'Accessibility', href: '/accessibility' },
  ],
};

const socialLinks = [
  { icon: Facebook, href: 'https://facebook.com/corecescake', label: 'Facebook' },
  { icon: Instagram, href: 'https://instagram.com/corecescake', label: 'Instagram' },
  { icon: Twitter, href: 'https://twitter.com/corecescake', label: 'Twitter' },
  { icon: Mail, href: 'mailto:hello@corecescake.com', label: 'Email' },
];

const features = [
  { icon: Truck, title: 'Free Delivery', description: 'On orders over ₱2,000' },
  { icon: Shield, title: 'Quality Guarantee', description: '100% satisfaction or refund' },
  { icon: Heart, title: 'Handcrafted Daily', description: 'Fresh from our ovens' },
  { icon: Cake, title: 'Custom Designs', description: 'Made for your occasion' },
];

const contactInfo = [
  { icon: MapPin, text: '123 Baker Street, Manila, Philippines' },
  { icon: Phone, text: '+63 2 8123 4567' },
  { icon: Mail, text: 'hello@corecescake.com' },
  { icon: Clock, text: 'Mon-Sat: 8AM-8PM | Sun: 9AM-6PM' },
];

interface FooterProps {
  variant?: 'default' | 'minimal' | 'customer' | 'admin';
  className?: string;
}

export function Footer({ variant = 'default', className = '' }: FooterProps) {
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const handleNewsletterSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = newsletterEmail.trim().toLowerCase();
    try {
      const saved = JSON.parse(localStorage.getItem('corecescake-newsletter') || '[]') as unknown;
      if (!Array.isArray(saved) || !saved.every(value => typeof value === 'string')) {
        throw new Error('Saved newsletter subscriptions are invalid.');
      }
      if (saved.includes(email)) {
        toast.info('You are already subscribed.');
        return;
      }
      localStorage.setItem('corecescake-newsletter', JSON.stringify([...saved, email]));
      toast.success('Thanks for subscribing!');
      setNewsletterEmail('');
    } catch (error) {
      console.error('Could not save newsletter subscription:', error);
      toast.error('Could not save your subscription. Please try again.');
    }
  };

  if (variant === 'minimal') {
    return (
      <footer className={cn('border-t border-border bg-white py-6', className)}>
        <div className="container-page flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-body-sm text-text-muted">
            © {new Date().getFullYear()} CorecesCake. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/privacy" className="text-body-sm text-text-muted hover:text-primary transition-colors">Privacy</Link>
            <Link to="/terms" className="text-body-sm text-text-muted hover:text-primary transition-colors">Terms</Link>
            <Link to="/cookies" className="text-body-sm text-text-muted hover:text-primary transition-colors">Cookies</Link>
          </div>
        </div>
      </footer>
    );
  }

  if (variant === 'admin') {
    return (
      <footer className={cn('border-t border-border bg-white py-4', className)}>
        <div className="container-page flex items-center justify-between">
          <p className="text-body-sm text-text-muted">
            © {new Date().getFullYear()} CorecesCake Admin. Internal use only.
          </p>
          <span className="text-body-sm text-text-muted">v1.0.0</span>
        </div>
      </footer>
    );
  }

  return (
    <footer className={cn('bg-charcoal-900 text-charcoal-100', className)}>
      {/* Main Footer */}
      <div className="container-page py-16 lg:py-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-6" aria-label="CorecesCake Home">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                <Cake className="w-6 h-6 text-white" />
              </div>
              <span className="text-display-sm font-display font-medium text-white">CorecesCake</span>
            </Link>
            <p className="text-body text-charcoal-400 mb-6 max-w-xs text-pretty">
              Handcrafted artisan cakes made with love and the finest ingredients.
              Sweet moments start here.
            </p>
            <div className="flex items-center gap-4">
              {socialLinks.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-10 h-10 rounded-lg bg-charcoal-800 flex items-center justify-center text-charcoal-400 hover:bg-charcoal-700 hover:text-white transition-colors"
                >
                  <Icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation Columns */}
          <nav aria-label="Customer links">
            <h4 className="text-heading-xs font-semibold text-white uppercase tracking-wider mb-4">Shop</h4>
            <ul className="space-y-3" role="list">
              {navigation.customer.map(item => (
                <li key={item.label}>
                  <Link
                    to={item.href}
                    className="text-body-sm text-charcoal-400 hover:text-primary transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Support links">
            <h4 className="text-heading-xs font-semibold text-white uppercase tracking-wider mb-4">Support</h4>
            <ul className="space-y-3" role="list">
              {navigation.support.map(item => (
                <li key={item.label}>
                  <Link
                    to={item.href}
                    className="text-body-sm text-charcoal-400 hover:text-primary transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company links">
            <h4 className="text-heading-xs font-semibold text-white uppercase tracking-wider mb-4">Company</h4>
            <ul className="space-y-3" role="list">
              {navigation.company.map(item => (
                <li key={item.label}>
                  <Link
                    to={item.href}
                    className="text-body-sm text-charcoal-400 hover:text-primary transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Legal links">
            <h4 className="text-heading-xs font-semibold text-white uppercase tracking-wider mb-4">Legal</h4>
            <ul className="space-y-3" role="list">
              {navigation.legal.map(item => (
                <li key={item.label}>
                  <Link
                    to={item.href}
                    className="text-body-sm text-charcoal-400 hover:text-primary transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      {/* Features Bar */}
      <div className="border-t border-charcoal-800 py-8">
        <div className="container-page">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                  <feature.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-white">{feature.title}</p>
                  <p className="text-body-sm text-charcoal-500">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Contact & Newsletter */}
      <div className="border-t border-charcoal-800 py-8">
        <div className="container-page">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h4 className="text-heading-sm font-medium text-white mb-4">Visit Our Bakery</h4>
              <ul className="space-y-3" role="list">
                {contactInfo.map((item, index) => (
                  <li key={index} className="flex items-start gap-3 text-charcoal-400">
                    <item.icon className="w-5 h-5 flex-shrink-0 mt-0.5 text-primary/70" />
                    <span className="text-body-sm">{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-heading-sm font-medium text-white mb-4">Newsletter</h4>
              <p className="text-body-sm text-charcoal-400 mb-4">
                Subscribe for new flavors, seasonal specials, and exclusive offers.
              </p>
              <form className="flex flex-col sm:flex-row gap-3 max-w-md" onSubmit={handleNewsletterSubmit}>
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="flex-1 px-4 py-3 text-body-sm bg-charcoal-800 border border-charcoal-700 rounded-lg placeholder-charcoal-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  aria-label="Email address"
                  value={newsletterEmail}
                  onChange={event => setNewsletterEmail(event.target.value)}
                  required
                />
                <button
                  type="submit"
                  className="px-6 py-3 text-body-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors whitespace-nowrap"
                >
                  Subscribe
                </button>
              </form>
              <p className="text-caption text-charcoal-500 mt-3">No spam, unsubscribe anytime.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-charcoal-800 py-6">
        <div className="container-page">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-body-sm text-charcoal-500">
              © {new Date().getFullYear()} CorecesCake. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <Link to="/privacy" className="text-body-sm text-charcoal-500 hover:text-primary transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="text-body-sm text-charcoal-500 hover:text-primary transition-colors">Terms of Service</Link>
              <Link to="/cookies" className="text-body-sm text-charcoal-500 hover:text-primary transition-colors">Cookie Policy</Link>
              <Link to="/accessibility" className="text-body-sm text-charcoal-500 hover:text-primary transition-colors">Accessibility</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}