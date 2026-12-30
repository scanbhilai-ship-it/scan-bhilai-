import React from 'react';
import {
  Briefcase,
  Building2,
  Car,
  Eye,
  Gem,
  GraduationCap,
  Hammer,
  Hotel,
  Scale,
  Scissors,
  ShoppingBasket,
  Smartphone,
  Stethoscope,
  Wrench,
} from 'lucide-react';
import { type MainCategoryId, normalizeCategoryId } from '../data/categories';

interface CategoryIconProps {
  categoryId?: string;
  className?: string;
}

const ICON_MAP: Record<MainCategoryId, React.FC<{ className?: string }>> = {
  hotels_dining: Hotel,
  hospitals_medical: Stethoscope,
  optical_eyecare: Eye,
  jewellery_luxury: Gem,
  properties: Building2,
  jobs_career: Briefcase,
  automobiles_transport: Car,
  electronics_appliances: Smartphone,
  home_services: Wrench,
  grocery_kirana: ShoppingBasket,
  hardware_construction: Hammer,
  education_coaching: GraduationCap,
  salon_beauty_fashion: Scissors,
  professional_digital: Scale,
};

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  categoryId,
  className = 'h-5 w-5',
}) => {
  const canonical = normalizeCategoryId(categoryId);
  const Icon = ICON_MAP[canonical] || Building2;
  return <Icon className={className} />;
};

export default CategoryIcon;
