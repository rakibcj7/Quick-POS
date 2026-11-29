import type { ReactNode } from 'react';
import AppShellClient from '@/components/AppShellClient';

type AppShellProps = {
  title: string;
  subtitle?: string;
  titleKey?: string;
  subtitleKey?: string;
  back?: string;
  children: ReactNode;
  wide?: boolean;
};

export default function AppShell({ title, subtitle, titleKey, subtitleKey, back, children, wide }: AppShellProps) {
  return (
    <AppShellClient title={title} subtitle={subtitle} titleKey={titleKey} subtitleKey={subtitleKey} back={back} wide={wide}>
      {children}
    </AppShellClient>
  );
}