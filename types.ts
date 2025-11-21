import { LucideIcon } from 'lucide-react';

export interface MenuItem {
  id: string;
  label: string;
  icon?: LucideIcon;
}

export interface MenuCategory {
  title: string;
  items: MenuItem[];
}

export interface ProductImage {
  id: string;
  url: string;
  name: string;
  base64?: string; // Added for API payloads
  mimeType?: string;
}

export interface GeneratedResult {
  id: string;
  title: string;
  imageUrl: string;
  description: string;
  // Fix: Add orientation property to GeneratedResult interface
  orientation?: 'horizontal' | 'vertical';
}