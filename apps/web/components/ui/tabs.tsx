import * as TabsPrimitive from '@radix-ui/react-tabs';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';
import styles from '@/styles/admin.module.css';

export function Tabs({
  value,
  onValueChange,
  tabs,
}: {
  value: string;
  onValueChange: (value: string) => void;
  tabs: Array<{ value: string; label: string; content: ReactNode; icon: LucideIcon }>;
}) {
  return (
    <TabsPrimitive.Root dir="rtl" orientation="vertical" value={value} onValueChange={onValueChange} className={styles.editor}>
      <TabsPrimitive.List className={styles.tabs} aria-label="أقسام التحرير">
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger key={tab.value} value={tab.value}>
            {tab.value === value && (
              <motion.span
                className={styles.pill}
                layoutId="content-tab"
                transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              />
            )}
            <tab.icon size={17} aria-hidden />
            {tab.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {tabs.map((tab) => (
        <TabsPrimitive.Content key={tab.value} value={tab.value} className={styles.panel}>
          {tab.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
