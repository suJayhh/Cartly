import { localDb } from "@/db/index";

export default async function DevDbPage() {
  const { stores, products, pricing, users, scanHistory, scanItems } = await localDb.query;

  // Get sample products
  const sampleProducts = await localDb.query.products.findMany({
    limit: 10,
  });

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-8">
      <h1 className="text-3xl font-bold mb-8 text-emerald-400">🛠️ Dev DB Admin</h1>
      
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Stores</div>
          <div className="text-2xl font-bold text-blue-400">{stores.length}</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Products</div>
          <div className="text-2xl font-bold text-green-400">{products.length}</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Pricing Records</div>
          <div className="text-2xl font-bold text-purple-400">{pricing.length}</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Users</div>
          <div className="text-2xl font-bold text-yellow-400">{users.length}</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Scan History</div>
          <div className="text-2xl font-bold text-red-400">{scanHistory.length}</div>
        </div>
        <div className="bg-slate-800 p-4 rounded-lg">
          <div className="text-slate-400 text-sm">Scan Items</div>
          <div className="text-2xl font-bold text-cyan-400">{scanItems.length}</div>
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
              const priceRecord = pricing.find(p => p.productId === product.id);
              return (
                <tr key={product.id} className={i % 2 === 0 ? "bg-slate-800" : "bg-slate-750"}>
                  <td className="p-3 text-sm text-slate-400">{product.id}</td>
                  <td className="p-3">{product.name}</td>
                  <td className="p-3 text-slate-400">{product.brand || "-"}</td>
                  <td className="p-3 text-green-400">${priceRecord?.price?.toFixed(2) || "N/A"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-8 p-4 bg-emerald-900/30 border border-emerald-700 rounded-lg">
        <p className="text-emerald-400">✅ Database seeded successfully with {products.length} products and {pricing.length} pricing records</p>
      </div>
    </div>
  );
}