'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { GithubIcon, Heart, Twitter, Sparkles } from 'lucide-react';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative mt-20 pt-20 pb-10 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary/5 rounded-full filter blur-3xl"></div>
        <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-secondary/5 rounded-full filter blur-3xl"></div>
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
              className="flex flex-col space-y-4"
            >
              <Link href="/" className="flex items-center space-x-2">
                <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white">
                  <Sparkles className="h-5 w-5" />
                </div>
                <span className="font-bold text-xl">AI Tools Handbook</span>
              </Link>
              <p className="text-muted-foreground max-w-md">
                Discover the best AI tools available on the internet. A curated collection of tools for content creation, image generation, productivity, and more.
              </p>
              <div className="flex space-x-4 pt-2">
                <a
                  href="https://twitter.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-full glass-button hover:shadow-glow transition-all"
                >
                  <Twitter size={18} />
                </a>
                <a
                  href="https://github.com/thanmaisai/aura"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-full glass-button hover:shadow-glow transition-all"
                >
                  <GithubIcon size={18} />
                </a>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            viewport={{ once: true }}
          >
            <h3 className="font-bold text-lg mb-4">Navigation</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#categories" className="text-muted-foreground hover:text-foreground transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-muted-foreground hover:text-foreground transition-colors">
                  About Us
                </Link>
              </li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
          >
            <h3 className="font-bold text-lg mb-4">Categories</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/?category=Chatbot" className="text-muted-foreground hover:text-foreground transition-colors">
                  Chatbots
                </Link>
              </li>
              <li>
                <Link href="/?category=Image%20Generation" className="text-muted-foreground hover:text-foreground transition-colors">
                  Image Generation
                </Link>
              </li>
              <li>
                <Link href="/?category=Productivity" className="text-muted-foreground hover:text-foreground transition-colors">
                  Productivity
                </Link>
              </li>
              <li>
                <Link href="/?category=Development" className="text-muted-foreground hover:text-foreground transition-colors">
                  Development
                </Link>
              </li>
            </ul>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          viewport={{ once: true }}
          className="flex flex-col md:flex-row justify-between items-center mt-16 pt-8 border-t border-border"
        >
          <p className="text-sm text-muted-foreground mb-4 md:mb-0">
            © {currentYear} AI Tools Handbook. All rights reserved.
          </p>
          <div className="flex items-center space-x-4">
            <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Terms of Service
            </Link>
            <span className="text-sm text-muted-foreground flex items-center">
              Made with <Heart className="h-3 w-3 mx-1 text-secondary" /> by AI Tools Team
            </span>
          </div>
        </motion.div>
      </div>
    </footer>
  );
}
