'use client';

import Link from 'next/link';
import Navigation from '@/components/Navigation';
import { useStore } from '@/store/useStore';

export default function Home() {
  const { shoppingList, selectedStore } = useStore();

  // Calculate savings based on shopping list
  // Note: For a real app, this would be historical data. 
  // Here we'll calculate based on current list to show functionality.
  const totalLoblawsPrice = shoppingList.reduce((sum, item) => sum + (item.isOnSale && item.salePrice ? item.salePrice : item.price), 0);
  
  // Mock price matched total for demonstration (in reality, would compare against best deals)
  const priceMatchedTotal = totalLoblawsPrice * 0.79; // ~21% savings
  const totalSavings = totalLoblawsPrice - priceMatchedTotal;
  const savingsPercentage = totalLoblawsPrice > 0 ? Math.round((totalSavings / totalLoblawsPrice) * 100) : 0;

  // Mock history items for demonstration
  const historyItems = [
    {
      id: 'h1',
      name: 'Organic Gala Apples',
      details: '3lb Bag • Loblaws Price: $8.49',
      matchedPrice: 5.97,
      competitor: 'Sobeys',
      location: 'Richmond Hill',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBFc3quPpIC1zRs2v8nH4rkx509iE40DYp3YAd2o9dEgRCBO57S8DW0X9x254UcL70OldMkjWYXesEGbks-NLeR76QOHDD0LxsCHtQg9WIItoBoYMZuZ82q275EComhfYQPHvPuhvJqjZyoOxeDKzY-Nmo-1ltH-2oS54IW_3kESAL9kRaxB3-gYlc3gaRoDm5pJYxclXfPHpQ4gN_LV0Be-WcUgfRY8TUZId5IFFm1j3OpiLyCPlrI-6Ob24l9SG6WobCSi6j1QWL7',
    },
    {
      id: 'h2',
      name: 'Unsweetened Almond Milk',
      details: '1.89 L • Loblaws Price: $4.99',
      matchedPrice: 3.49,
      competitor: 'Metro',
      location: 'Richmond Hill',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBqeBjgOi4iVShDAA4Tcqhk9NTX-OO4TyUVgdtc_X1z0hJXfafwNEMRIRRwCOY0o5fA3oiw1Iky4Rd2epDNKuCZ9n8y8Q4Afa2ouv88jagpSZ-YjPFgGAiHYl0H6jQDqJOher260uZf91Ar_CLtmgFc2EVpPWeLW9q2Z9HISuWCCThoMBOUGv9so9OQR3fxC_ps01C6Lc3eyGiYqXC79PF2VjFkoFbK6PSWRrJa4_xxLzow5JxT3SXgfeP24cRRb1qBw5CUEIYuw_Zs',
    },
    {
      id: 'h3',
      name: 'Liberté Greek Yogurt',
      details: '750g • Loblaws Price: $7.29',
      matchedPrice: 5.44,
      competitor: 'No Frills',
      location: 'Richmond Hill',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAZwBcPs50wGwnE1RMSUD6jE3VAkJJkPm3Bk7c1k36X_4p-cp0Xj37VyGOuYpamNLcTFQzsd2k6ndQd8AGz8EzKBfio0lPiNeHNFBQ7KwCJEtu3iTPcQfvDdUFSyXL_Fd8YfY9_mytZzd9n_DRbNH6zrn7EQmVWYbmPAwSOyyucohfZFAP07LAMLbRQoLtMoJ_9gIDnmT0CgP0AYYO2v4qcMe_WeHSZQC0-xRxv9Bvp1eh9bEwYFsSPhgMBKk3nxjC_n5zmeEj-SwQ5',
    }
  ];

  return (
    <div className="bg-[#f3faff] text-[#071e27] min-h-screen pb-32 font-['Inter']">
      {/* TopAppBar */}
      <header className="w-full top-0 sticky z-50 bg-[#f3faff] dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
        <div className="flex justify-between items-center px-6 py-4 w-full">
            <div className="flex items-center gap-4">
                <button
                    className="hover:opacity-80 transition-opacity active:scale-95 duration-150 text-[#1B5E20] dark:text-[#88d982]">
                    <span className="material-symbols-outlined">menu</span>
                </button>
                <div className="flex flex-col">
                    <h1 className="text-xl font-bold text-[#1B5E20] dark:text-[#88d982] font-['Plus_Jakarta_Sans'] tracking-tight">
                        Aisle Insight</h1>
                    <p className="text-[10px] text-[#1B5E20]/70 font-medium leading-none mt-0.5 tracking-wide">Richmond Hill,
                        ON</p>
                </div>
            </div>
            <button
                className="hover:opacity-80 transition-opacity active:scale-95 duration-150 text-[#1B5E20] dark:text-[#88d982]">
                <span className="material-symbols-outlined">account_circle</span>
            </button>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-6 py-8 space-y-8">
        {/* Section: Store Selection */}
        <section className="space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold tracking-tight text-slate-500 uppercase">Primary Store</h2>
            </div>
            <div className="relative">
                <button
                    className="w-full flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
                            <span className="text-white font-black text-xl leading-none">L</span>
                        </div>
                        <div className="text-left">
                            <p className="text-xs text-slate-500 font-medium leading-none mb-1">Current Store</p>
                            <p className="font-bold text-[#071e27]">{selectedStore?.name || 'Loblaws Maple Leaf Gardens'}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">60 Carlton St., Toronto, ON M5B 1L1</p>
                        </div>
                    </div>
                    <span className="material-symbols-outlined text-slate-400">expand_more</span>
                </button>
            </div>
        </section>

        {/* Hero: Total Savings */}
        <section className="grid grid-cols-12 gap-4">
            <div
                className="col-span-12 bg-white p-8 rounded-3xl border-l-4 border-[#005faf] shadow-sm relative overflow-hidden">
                <div className="absolute -right-4 -top-4 opacity-5 pointer-events-none">
                    <span className="material-symbols-outlined text-9xl">savings</span>
                </div>
                <div className="relative z-10">
                    <p className="text-xs uppercase tracking-widest font-bold text-[#005faf] mb-2">Total Weekly
                        Savings</p>
                    <div className="flex items-baseline gap-2">
                        <span className="text-6xl font-extrabold font-['Plus_Jakarta_Sans'] tracking-tighter text-[#1B5E20]">${totalSavings > 0 ? totalSavings.toFixed(2) : '54.30'}</span>
                        <span className="text-[#1B5E20] font-semibold flex items-center gap-1">
                            <span className="material-symbols-outlined text-sm">trending_down</span>
                            {savingsPercentage > 0 ? savingsPercentage : '21'}% saved
                        </span>
                    </div>
                </div>
            </div>
            {/* Price Comparison Cards */}
            <div className="col-span-6 bg-[#e6f6ff] p-6 rounded-xl flex flex-col justify-between h-32">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Loblaws Total</p>
                <p className="text-2xl font-bold text-[#071e27]">${totalLoblawsPrice > 0 ? totalLoblawsPrice.toFixed(2) : '258.15'}</p>
            </div>
            <div className="col-span-6 bg-[#A5D6A7] p-6 rounded-xl flex flex-col justify-between h-32">
                <p className="text-xs font-semibold text-[#1B5E20] uppercase tracking-wider">Price Matched</p>
                <p className="text-2xl font-bold text-[#1B5E20]">${priceMatchedTotal > 0 ? priceMatchedTotal.toFixed(2) : '203.85'}</p>
            </div>
        </section>

        {/* Section: Price Match Breakdown */}
        <section className="space-y-6">
            <div className="flex justify-between items-end">
                <h2 className="text-xl font-bold tracking-tight text-[#071e27] font-['Plus_Jakarta_Sans']">History</h2>
                <button className="text-[#005faf] font-semibold text-sm hover:underline">View All 12</button>
            </div>
            <div className="space-y-4">
                {historyItems.map((item) => (
                  <div
                      key={item.id}
                      className="bg-white p-5 rounded-xl group transition-all hover:bg-slate-50 border border-slate-50 shadow-sm">
                      <div className="flex gap-4">
                          <div className="w-20 h-20 bg-[#f3faff] rounded-lg flex-shrink-0 overflow-hidden">
                              <img alt={item.name} className="w-full h-full object-cover" src={item.image} />
                          </div>
                          <div className="flex-1 flex flex-col justify-between py-1">
                              <div className="flex justify-between items-start">
                                  <div>
                                      <h3 className="font-bold text-[#071e27] leading-tight font-['Plus_Jakarta_Sans']">{item.name}</h3>
                                      <p className="text-xs text-slate-400 mt-1">{item.details}</p>
                                  </div>
                                  <span className="material-symbols-outlined text-[#A5D6A7]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                              </div>
                              <div className="flex items-center gap-3">
                                  <span className="bg-[#A5D6A7] text-[#1B5E20] text-sm font-bold px-3 py-1 rounded-full">
                                      Matched ${item.matchedPrice.toFixed(2)}
                                  </span>
                                  <div className="flex flex-col">
                                      <span className="text-xs font-medium text-slate-500">at {item.competitor}</span>
                                      <span className="text-[10px] text-slate-400">{item.location}</span>
                                  </div>
                              </div>
                          </div>
                      </div>
                  </div>
                ))}
            </div>
        </section>

        {/* CTA Action */}
        <button
            className="w-full py-5 px-8 rounded-xl bg-[#1B5E20] text-white font-bold text-lg shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3">
            <span className="material-symbols-outlined">auto_stories</span>
            View Price Match Flyers
        </button>
      </main>

      {/* Bottom Navigation */}
      <Navigation />
    </div>
  );
}
