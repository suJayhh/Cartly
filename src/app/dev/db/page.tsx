import { db } from "@/db/index";
import { stores, products, pricing, users, scanHistory, scanItems } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export default async function DevDbPage() {
  const [storeCount] = await db.select({ count: sql<number>`count(*)` }).from(stores);
  const [productCount] = await db.select({ count: sql<number>`count(*)` }).from(products);
  const [pricingCount] = await db.select({ count: sql<number>`count(*)` }).from(pricing);
  const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
  const [scanHistoryCount] = await db.select({ count: sql<number>`count(*)` }).from(scanHistory);
  const [scanItemsCount] = await db.select({ count: sql<number>`count(*)` }).from(scanItems);

  // Get sample products
  const sampleProducts = await db.select().from(products).limit(10);

  // Get pricing for sample display
  const allPricing = await db.select().from(pricing);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-8">
      <h1 className="text-3xl font-bold mb-8 text-emerald-400">🛠️ Dev DB Admin</h1>
      
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Stores</div>
          <div className="text-2xl font-bold text-blue-400">{storeCount.count}</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Products</div>
          <div className="text-2xl font-bold text-green-400">{productCount.count}</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Pricing Records</div>
          <div className="text-2xl font-bold text-purple-400">{pricingCount.count}</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Users</div>
          <div className="text-2xl font-bold text-yellow-400">{userCount.count}</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Scan History</div>
          <div className="text-2xl font-bold text-red-400">{scanHistoryCount.count}</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Scan Items</div>
          <div className="text-2xl font-bold text-cyan-400">{scanItemsCount.count}</div>
        </div>
      </div>

      <h2 className="text-xl font-semibold mb-4">Sample Products (first 10)</h2>
      <div className="bg-slate-800 rounded-lg overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-700">
            <tr>
              <th className="p-3">ID</th>
              <th className="p-3">Name</th>
              <th className="p-3">Brand</th>
              <th className="p-3">Price</th>
            </tr>
          </thead>
          <tbody>
            {sampleProducts.map((product, i) => {
              const priceRecord = allPricing.find(p => p.productId === product.id);
              return (
                <tr key={product.id} className={i % 2 === 0 ? "bg-slate-800" : "bg-slate-750"}>
                  <td className="p-3 text-sm text-slate-400">{product.id}</td>
                  <td className="p-3">{product.normalizedName}</td>
                  <td className="p-3 text-slate-400">{product.brand || "-"}</td>
                  <td className="p-3 text-green-400">${priceRecord?.price?.toFixed(2) || "N/A"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-8 p-4 bg-emerald-900/30 border border-emerald-700 rounded-lg">
        <p className="text-emerald-400">✅ Database seeded successfully with {productCount.count} products and {pricingCount.count} pricing records</p>
      </div>
    </div>
  );
}
