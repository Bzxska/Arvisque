import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { CollectionPage } from './components/CollectionPage';
import { MadeWorksPage } from './components/MadeWorksPage';
import { SizingPage } from './components/SizingPage';
import { ProductDetailModal } from './components/ProductDetailModal';
import { PastWorkDetailModal } from './components/PastWorkDetailModal';
import { BagAndCheckoutDrawer } from './components/BagAndCheckoutDrawer';
import { OrderTrackingModal } from './components/OrderTrackingModal';
import { GroupSizeSheetModal } from './components/GroupSizeSheetModal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { LiveVisualEditorOverlay } from './components/LiveVisualEditorOverlay';
import { StoreFooter } from './components/StoreFooter';
import { SpaceY2KBackdrop } from './components/SpaceY2KBackdrop';

function StoreShell() {
  const { view, toastMessage, visualEditMode } = useStore();

  return (
    <div
      className={`relative min-h-screen bg-[#090A0E] text-[#F3F4F6] flex flex-col pb-16 sm:pb-0 ${
        visualEditMode ? 'pt-[49px]' : ''
      }`}
    >
      <SpaceY2KBackdrop />
      <LiveVisualEditorOverlay />
      <Navbar />

      <main className="relative z-10 flex-1">
        {view === 'home' && <HomePage />}
        {view === 'collection' && <CollectionPage />}
        {view === 'made' && <MadeWorksPage />}
        {view === 'sizing' && <SizingPage />}
        {view === 'admin' && <AdminDashboard />}
      </main>

      {view !== 'admin' && <StoreFooter />}

      <ProductDetailModal />
      <PastWorkDetailModal />
      <BagAndCheckoutDrawer />
      <OrderTrackingModal />
      <GroupSizeSheetModal />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 z-[90] rounded-full px-5 py-3 bg-[#111319]/95 backdrop-blur-md border border-[#2E90FA]/55 text-xs font-medium text-[#F3F4F6] max-w-[92vw] text-center shadow-[0_0_24px_rgba(46,144,250,0.25)] no-print"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StoreShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
