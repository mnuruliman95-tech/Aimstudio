import { 
  Camera, 
  Hand, 
  ShoppingBag, 
  Utensils, 
  Star, 
  Megaphone, 
  Users, 
  Baby, 
  GraduationCap, 
  Heart, 
  Plane, 
  UserSquare2, 
  Home, 
  Pencil, 
  Images,
  User,
  Smile,
  Sticker,
  Scissors, 
  Clock, 
  Video, 
  Mic, 
  BarChart2 
} from 'lucide-react';
import { MenuCategory, ProductImage } from './types';

export const MENU_CATEGORIES: MenuCategory[] = [
  {
    title: "PHOTO STUDIO",
    items: [
      { id: 'mockup', label: 'Mockup Studio', icon: Camera },
      { id: 'pov', label: 'POV Tangan', icon: Hand },
    ]
  },
  {
    title: "UGC CONTENT",
    items: [
      { id: 'affiliate', label: 'AffiliateGo', icon: ShoppingBag },
      { id: 'food', label: 'Food Selfie', icon: Utensils },
      { id: 'review', label: 'Product Review', icon: Star },
      { id: 'ads', label: 'Iklan Produk', icon: Megaphone },
    ]
  },
  {
    title: "FAMILY & LIFESTYLE",
    items: [
      { id: 'family', label: 'Foto Keluarga', icon: Users },
      { id: 'newborn', label: 'New Born Studio', icon: Baby },
      { id: 'kids', label: 'Foto Profesi Anak', icon: GraduationCap },
      { id: 'wedding', label: 'Wedding', icon: Heart },
      { id: 'umrah', label: 'Foto Umrah/Haji', icon: Plane },
      { id: 'pasfoto', label: 'Pas Foto Warna', icon: UserSquare2 },
      { id: 'home', label: 'Desain Rumah', icon: Home },
      { id: 'sketch', label: 'Sketsa Gambar', icon: Pencil },
      { id: 'carousel', label: 'Bikin Carousel', icon: Images },
    ]
  },
  {
    title: "CREATIVE TOOLS",
    items: [
      { id: 'mini', label: 'Miniature Me', icon: User },
      { id: 'idol', label: 'Halu Idol', icon: Smile },
      { id: 'sticker', label: 'Sticker Tempel', icon: Sticker },
      { id: 'hair', label: 'Hair Generator', icon: Scissors },
      { id: 'story', label: 'Story Update', icon: Clock },
    ]
  },
  {
    title: "VIDEO & AUDIO",
    items: [
      { id: 'veo', label: 'VEO Generator', icon: Video },
      { id: 'voice', label: 'Voice Over', icon: Mic },
      { id: 'analyze', label: 'Video Analyzer', icon: BarChart2 },
    ]
  }
];

export const INITIAL_PRODUCT_IMAGES: ProductImage[] = [
  { id: '1', url: 'https://picsum.photos/id/100/200/200', name: 'Sepatu Pria' }, // Shoe-ish
  { id: '2', url: 'https://picsum.photos/id/102/200/200', name: 'Topi' }, // Berry/Hat-ish
  { id: '3', url: 'https://picsum.photos/id/103/200/200', name: 'Baju' }, // Feet/Shoe-ish
];

export const MOCK_RESULTS = [
  {
    id: 'r1',
    title: 'Gaya Urban Klasik',
    imageUrl: 'https://picsum.photos/id/338/600/400',
    description: 'Model pria memakai baju/topi dengan latar belakang urban gelap.'
  },
  {
    id: 'r2',
    title: 'Langkah Dinamis di Kota',
    imageUrl: 'https://picsum.photos/id/342/600/400',
    description: 'Model berjalan di jalanan kota yang hujan.'
  }
];