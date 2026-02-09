'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import {
  BuildingOfficeIcon,
  UserGroupIcon,
  TrophyIcon,
  HeartIcon,
} from '@heroicons/react/24/outline'

const values = [
  {
    icon: BuildingOfficeIcon,
    title: 'Premium Properties',
    description: 'We curate only the finest properties, ensuring quality and value in every listing.',
  },
  {
    icon: UserGroupIcon,
    title: 'Expert Team',
    description: 'Our experienced professionals guide you through every step of your property journey.',
  },
  {
    icon: TrophyIcon,
    title: 'Award Winning',
    description: 'Recognized for excellence in real estate services across Kurdistan and Iraq.',
  },
  {
    icon: HeartIcon,
    title: 'Customer First',
    description: 'Your satisfaction is our priority. We go above and beyond to meet your needs.',
  },
]

const team = [
  {
    name: 'Ahmed Hassan',
    role: 'CEO & Founder',
    image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400',
  },
  {
    name: 'Sara Ali',
    role: 'Head of Sales',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400',
  },
  {
    name: 'Mohammed Kareem',
    role: 'Property Manager',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
  },
  {
    name: 'Lana Mustafa',
    role: 'Customer Relations',
    image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400',
  },
]

export default function AboutPage() {
  return (
    <div className="pt-20 lg:pt-24 min-h-screen">
      {/* Hero Section */}
      <section className="relative py-16 lg:py-24">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl"
          >
            <span className="inline-block px-4 py-2 bg-accent-500/20 text-accent-400 rounded-full text-sm font-medium mb-6">
              About REMS
            </span>
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Redefining Real Estate in
              <span className="text-accent-400"> Kurdistan</span>
            </h1>
            <p className="text-lg text-gray-400 leading-relaxed">
              Since 2015, REMS has been the leading premium real estate platform in Kurdistan and Iraq.
              We connect buyers, sellers, and renters with exceptional properties, providing
              unparalleled service and expertise in every transaction.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 lg:py-24 bg-navy-900/50">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Our Core Values
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              These principles guide everything we do and help us deliver exceptional results for our clients.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, index) => (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-navy-700 rounded-2xl p-6 border border-navy-600 text-center"
              >
                <div className="w-14 h-14 bg-accent-500/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <value.icon className="w-7 h-7 text-accent-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{value.title}</h3>
                <p className="text-gray-400 text-sm">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-16 lg:py-24">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">
                Our Story
              </h2>
              <div className="space-y-4 text-gray-400">
                <p>
                  REMS was founded with a simple vision: to transform the real estate experience
                  in Kurdistan and Iraq. We saw an opportunity to bring transparency, professionalism,
                  and modern technology to a traditional industry.
                </p>
                <p>
                  Today, we&apos;re proud to be the region&apos;s most trusted real estate platform,
                  having helped thousands of families find their perfect homes and investors
                  discover lucrative opportunities.
                </p>
                <p>
                  Our commitment to excellence has earned us numerous awards and, more importantly,
                  the loyalty of our clients who return to us time and again.
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative h-[400px] rounded-2xl overflow-hidden"
            >
              <Image
                src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800"
                alt="REMS Office"
                fill
                className="object-cover"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-16 lg:py-24 bg-navy-900/50">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Meet Our Team
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Our dedicated professionals are here to help you every step of the way.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {team.map((member, index) => (
              <motion.div
                key={member.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-navy-700 rounded-2xl overflow-hidden border border-navy-600"
              >
                <div className="relative h-48">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="p-4 text-center">
                  <h3 className="font-semibold text-white">{member.name}</h3>
                  <p className="text-sm text-accent-400">{member.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
