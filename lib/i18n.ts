export type Lang = 'en' | 'bn';

export const DICTIONARY: Record<Lang, Record<string, string>> = {
  en: {
    'nav.home': 'Home',
    'nav.products': 'Products',
    'nav.sales': 'Sales',
    'nav.customers': 'Customers',
    'nav.suppliers': 'Suppliers',
    'nav.reports': 'Reports',
    'nav.settings': 'Settings',
    'nav.more': 'More',
    'nav.expenses': 'Expenses',
    'nav.dashboard': 'Dashboard',
    'nav.newSale': 'New sale',
    'nav.new': 'New',
    'nav.edit': 'Edit',
    'nav.details': 'Details',
    'settings.title': 'Settings',
    'settings.dataBackup': 'Data & Backup',
    'settings.preferences': 'Preferences',
    'settings.theme': 'Theme',
    'settings.language': 'Language',
    'settings.signOut': 'Sign out',
  },
  bn: {
    'nav.home': 'হোম',
    'nav.products': 'পণ্য',
    'nav.sales': 'বিক্রয়',
    'nav.customers': 'ক্রেতা',
    'nav.suppliers': 'সরবরাহকারী',
    'nav.reports': 'রিপোর্ট',
    'nav.settings': 'সেটিংস',
    'nav.more': 'আরও',
    'nav.expenses': 'খরচ',
    'nav.dashboard': 'ড্যাশবোর্ড',
    'nav.newSale': 'নতুন বিক্রয়',
    'nav.new': 'নতুন',
    'nav.edit': 'সম্পাদনা',
    'nav.details': 'বিস্তারিত',
    'settings.title': 'সেটিংস',
    'settings.dataBackup': 'ডেটা ও ব্যাকআপ',
    'settings.preferences': 'পছন্দসমূহ',
    'settings.theme': 'থিম',
    'settings.language': 'ভাষা',
    'settings.signOut': 'সাইন আউট',
  },
};

export function translate(lang: Lang, key: string): string {
  return DICTIONARY[lang]?.[key] ?? DICTIONARY.en[key] ?? key;
}