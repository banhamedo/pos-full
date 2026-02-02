import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'destructive' | 'info';
  className?: string;
  onClick?: () => void;
  href?: string;
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  description,
  trend,
  variant = 'default',
  className,
  onClick,
  href,
}: StatCardProps) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (href) {
      navigate(href);
    }
  };

  const isClickable = !!(onClick || href);

  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          card: 'bg-gradient-to-br from-cyan-500/10 to-teal-500/20 border-teal-200/50 dark:border-teal-800/50',
          icon: 'bg-gradient-to-br from-cyan-500 to-teal-600 text-white shadow-lg shadow-teal-500/30',
          text: 'text-teal-900 dark:text-teal-50',
        };
      case 'success':
        return {
          card: 'bg-gradient-to-br from-emerald-500/10 to-green-500/20 border-emerald-200/50 dark:border-emerald-800/50',
          icon: 'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/30',
          text: 'text-emerald-900 dark:text-emerald-50',
        };
      case 'warning':
        return {
          card: 'bg-gradient-to-br from-amber-500/10 to-orange-500/20 border-amber-200/50 dark:border-amber-800/50',
          icon: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/30',
          text: 'text-amber-900 dark:text-amber-50',
        };
      case 'destructive':
        return {
          card: 'bg-gradient-to-br from-rose-500/10 to-red-500/20 border-rose-200/50 dark:border-rose-800/50',
          icon: 'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-500/30',
          text: 'text-rose-900 dark:text-rose-50',
        };
      case 'info':
        return {
          card: 'bg-gradient-to-br from-blue-500/10 to-indigo-500/20 border-blue-200/50 dark:border-blue-800/50',
          icon: 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/30',
          text: 'text-blue-900 dark:text-blue-50',
        };
      default:
        return {
          card: 'bg-gradient-to-br from-slate-100 to-slate-200/50 border-slate-200 dark:from-slate-800 dark:to-slate-900 dark:border-slate-700',
          icon: 'bg-gradient-to-br from-slate-600 to-slate-800 text-white shadow-lg shadow-slate-500/30',
          text: 'text-slate-900 dark:text-slate-50',
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <Card 
      className={cn(
        "relative overflow-hidden border transition-all duration-300 hover:shadow-xl hover:-translate-y-1 group",
        styles.card,
        isClickable && "cursor-pointer active:scale-95",
        className
      )}
      onClick={isClickable ? handleClick : undefined}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-4 relative z-10">
            <div>
              <p className={cn("text-base font-bold opacity-80 mb-1", styles.text)}>
                {title}
              </p>
              <h3 className={cn("text-3xl font-black tracking-tight", styles.text)}>
                {value}
              </h3>
            </div>

            {(description || trend) && (
              <div className="flex items-center gap-2 text-sm font-medium opacity-90">
                {trend && (
                  <span className={cn(
                    "flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-white/50 dark:bg-black/20",
                    trend.isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                  )}>
                    {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
                  </span>
                )}
                {description && <span className={styles.text}>{description}</span>}
              </div>
            )}
          </div>

          <div className={cn(
            "p-3.5 rounded-2xl transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3",
            styles.icon
          )}>
            <Icon className="h-6 w-6" />
          </div>
        </div>

        {/* Decorative background elements */}
        <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full bg-white/20 blur-2xl group-hover:bg-white/30 transition-all duration-500"></div>
        <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-black/5 blur-2xl group-hover:bg-black/10 transition-all duration-500"></div>
      </CardContent>
    </Card>
  );
}
