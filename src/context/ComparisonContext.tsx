import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product } from '../types';
import { useToast } from './ToastContext';

interface ComparisonContextType {
  compareList: Product[];
  addToCompare: (product: Product) => boolean;
  removeFromCompare: (productId: string) => void;
  toggleCompare: (product: Product) => void;
  clearCompare: () => void;
  isInCompare: (productId: string) => boolean;
  compareCount: number;
  isCompareModalOpen: boolean;
  setIsCompareModalOpen: (open: boolean) => void;
  openCompareModal: () => void;
}

const ComparisonContext = createContext<ComparisonContextType | undefined>(undefined);

export const ComparisonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [compareList, setCompareList] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('markethub_compare_list');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const [isCompareModalOpen, setIsCompareModalOpen] = useState<boolean>(false);
  const { showToast } = useToast();

  useEffect(() => {
    try {
      localStorage.setItem('markethub_compare_list', JSON.stringify(compareList));
    } catch {}
  }, [compareList]);

  const isInCompare = (productId: string): boolean => {
    return compareList.some((p) => p.id === productId);
  };

  const addToCompare = (product: Product): boolean => {
    if (isInCompare(product.id)) {
      showToast(`"${product.name}" is already in comparison.`, 'info');
      return false;
    }

    if (compareList.length >= 3) {
      showToast('You can compare up to 3 products at a time. Remove one to add another.', 'error');
      return false;
    }

    const updated = [...compareList, product];
    setCompareList(updated);
    showToast(`Added to comparison (${updated.length}/3).`, 'success');
    return true;
  };

  const removeFromCompare = (productId: string) => {
    setCompareList((prev) => prev.filter((p) => p.id !== productId));
    showToast('Removed from comparison.', 'info');
  };

  const toggleCompare = (product: Product) => {
    if (isInCompare(product.id)) {
      removeFromCompare(product.id);
    } else {
      addToCompare(product);
    }
  };

  const clearCompare = () => {
    setCompareList([]);
    showToast('Comparison list cleared.', 'info');
  };

  const openCompareModal = () => {
    if (compareList.length < 2) {
      showToast('Select at least 2 products to compare side-by-side.', 'info');
      return;
    }
    setIsCompareModalOpen(true);
  };

  return (
    <ComparisonContext.Provider
      value={{
        compareList,
        addToCompare,
        removeFromCompare,
        toggleCompare,
        clearCompare,
        isInCompare,
        compareCount: compareList.length,
        isCompareModalOpen,
        setIsCompareModalOpen,
        openCompareModal,
      }}
    >
      {children}
    </ComparisonContext.Provider>
  );
};

export const useComparison = (): ComparisonContextType => {
  const context = useContext(ComparisonContext);
  if (!context) {
    throw new Error('useComparison must be used within a ComparisonProvider');
  }
  return context;
};
