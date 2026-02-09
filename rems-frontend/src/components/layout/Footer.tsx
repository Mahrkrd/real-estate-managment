'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  BuildingOfficeIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline'

const footerLinks = {
  company: [
    { name: 'About Us', href: '/about' },
    { name: 'Contact', href: '/contact' },
    { name: 'Careers', href: '#' },
    { name: 'Blog', href: '#' },
  ],
  properties: [
    { name: 'For Sale', href: '/properties?status=sale' },
    { name: 'For Rent', href: '/properties?status=rent' },
    { name: 'New Listings', href: '/properties' },
    { name: 'Featured', href: '/properties' },
  ],
  legal: [
    { name: 'Terms of Service', href: '#' },
    { name: 'Privacy Policy', href: '#' },
    { name: 'Cookie Policy', href: '#' },
  ],
}

const socialLinks = [
  { name: 'Facebook', href: '#', icon: 'fb' },
  { name: 'Twitter', href: '#', icon: 'tw' },
  { name: 'Instagram', href: '#', icon: 'ig' },
  { name: 'LinkedIn', href: '#', icon: 'li' },
]

export default function Footer() {
  return (
    <footer className="bg-navy-900 border-t border-navy-700">
      <div className="container-custom py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand Section */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center space-x-2 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-accent-400 to-accent-600 rounded-xl flex items-center justify-center">
                <BuildingOfficeIcon className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-white">REMS</span>
            </Link>
            <p className="text-gray-400 text-sm mb-6">
              Premium real estate platform helping you find your dream property with ease and confidence.
            </p>
            <div className="space-y-3">
              <div className="flex items-center space-x-3 text-gray-400">
                <MapPinIcon className="w-5 h-5 text-accent-400" />
                <span className="text-sm">Erbil, Kurdistan Region, Iraq</span>
              </div>
              <div className="flex items-center space-x-3 text-gray-400">
                <PhoneIcon className="w-5 h-5 text-accent-400" />
                <span className="text-sm">+964 750 123 4567</span>
              </div>
              <div className="flex items-center space-x-3 text-gray-400">
                <EnvelopeIcon className="w-5 h-5 text-accent-400" />
                <span className="text-sm">info@rems.com</span>
              </div>
            </div>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Company</h3>
            <ul className="space-y-2">
              {footerLinks.company.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-gray-400 hover:text-accent-400 transition-colors text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Properties Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Properties</h3>
            <ul className="space-y-2">
              {footerLinks.properties.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-gray-400 hover:text-accent-400 transition-colors text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Legal</h3>
            <ul className="space-y-2">
              {footerLinks.legal.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-gray-400 hover:text-accent-400 transition-colors text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="mt-12 pt-8 border-t border-navy-700 flex flex-col md:flex-row items-center justify-between">
          <p className="text-gray-500 text-sm">
            © {new Date().getFullYear()} REMS. All rights reserved.
          </p>
          
          {/* Social Links */}
          <div className="flex items-center space-x-4 mt-4 md:mt-0">
            {socialLinks.map((social) => (
              <motion.a
                key={social.name}
                href={social.href}
                whileHover={{ scale: 1.1, y: -2 }}
                whileTap={{ scale: 0.9 }}
                className="w-10 h-10 bg-navy-700 rounded-xl flex items-center justify-center text-gray-400 hover:text-accent-400 hover:bg-navy-600 transition-colors"
              >
                <span className="text-xs font-bold uppercase">{social.icon}</span>
              </motion.a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
