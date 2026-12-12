import React, { useState } from 'react';
import { 
  LayoutDashboard, ShoppingBag, Package, Users, BarChart3, Truck, 
  MessageSquare, BookOpen, Settings, Bell, Search, Calendar, ChevronDown, Plus, 
  Menu, Moon, Sun, ArrowUpRight
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area 
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Mock Data
const kpiCards = [
  { title: 'Total Orders', value: '1', change: '+100% vs Yesterday', icon: ShoppingBag, color: 'text-rose-800', bg: 'bg-rose-100' },
  { title: 'Total Sales', value: '৳ 1,300', change: '+100% vs Yesterday', icon: ShoppingBag, color: 'text-rose-800', bg: 'bg-rose-100' },
  { title: 'Total Items', value: '1', change: '+100% vs Yesterday', icon: Package, color: 'text-rose-800', bg: 'bg-rose-100' },
  { title: 'Total Customers', value: '1', change: '+100% vs Yesterday', icon: Users, color: 'text-rose-800', bg: 'bg-rose-100' },
];

export const EcomByteDashboard: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Sidebar */}
      <aside className={cn("w-64 bg-[#0F172A] text-white flex flex-col transition-all", !sidebarOpen && "w-20")}>
        <div className="p-6 flex items-center justify-between">
          <h1 className="text-xl font-bold">
            <span className="text-white">Ecom</span>
            <span className="text-rose-600 underline">Byte</span>
          </h1>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-slate-400 hover:text-white">
            <Menu className="w-5 h-5" />
          </button>
        </div>
        
        <nav className="flex-1 mt-6">
          {[
            { name: 'Dashboard', icon: LayoutDashboard, color: 'text-teal-400' },
            { name: 'Orders', icon: ShoppingBag, color: 'text-purple-400' },
            { name: 'Product', icon: Package, color: 'text-yellow-400' },
            { name: 'Users', icon: Users, color: 'text-orange-400' },
            { name: 'Reports', icon: BarChart3, color: 'text-pink-400' },
            { name: 'Courier', icon: Truck, color: 'text-green-400' },
          ].map((item) => (
            <button key={item.name} className={cn("flex items-center gap-4 p-4 w-full hover:bg-slate-800", item.name === 'Dashboard' && "bg-[#1E293B] border-l-4 border-rose-600")}>
              <item.icon className={cn("w-5 h-5", item.color)} />
              {sidebarOpen && <span>{item.name}</span>}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">
        {/* Navbar */}
        <header className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm mb-8">
          <button className="flex items-center gap-2 border border-slate-200 px-4 py-2 rounded-lg text-slate-600">
            <Calendar className="w-4 h-4" /> Today <ChevronDown className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-4">
            <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-bold">Stock Alert (1)</span>
            <button className="bg-rose-900 text-white px-4 py-2 rounded-lg font-bold">+ Create Order</button>
            <button className="border border-rose-600 text-rose-600 px-4 py-2 rounded-full font-bold">৳ Check Balance</button>
          </div>
        </header>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-4 gap-6">
          {kpiCards.map((card, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <div className={cn("p-3 rounded-lg w-12 h-12 flex items-center justify-center mb-4", card.bg)}>
                <card.icon className={cn("w-6 h-6", card.color)} />
              </div>
              <p className="text-slate-500 text-sm">{card.title}</p>
              <h2 className="text-2xl font-bold mt-1">{card.value}</h2>
              <p className="text-emerald-600 text-xs mt-2 flex items-center gap-1 font-semibold">
                <ArrowUpRight className="w-3 h-3" /> {card.change}
              </p>
            </div>
          ))}
        </div>

        {/* Charts & Tables Section */}
        <div className="grid grid-cols-12 gap-6 mt-6">
          {/* Order Activity */}
          <div className="col-span-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
             <h3 className="text-lg font-bold mb-4">Order Activity</h3>
             <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[{date: 'Sep-22', orders: 6}, {date: 'Sep-23', orders: 26}, {date: 'Oct-02', orders: 30}]}>
                    <Bar dataKey="orders" fill="#991B1B" radius={[4,4,0,0]} />
                    <XAxis dataKey="date" />
                    <Tooltip />
                  </BarChart>
                </ResponsiveContainer>
             </div>
          </div>
          {/* Top Selling Products */}
          <div className="col-span-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
             <h3 className="text-lg font-bold mb-4">Top Selling Products</h3>
             <table className="w-full text-xs">
               <thead><tr className="text-slate-400"><th>IMAGE</th><th>NAME</th><th>SOLD</th><th>PRICE</th></tr></thead>
               <tbody>
                  <tr className="border-t border-slate-100 p-2"><td>img</td><td>3D Hourglass...</td><td>1</td><td>৳ 1,150</td></tr>
               </tbody>
             </table>
          </div>
          
          {/* Row 3: Order Status & Areas */}
          <div className="col-span-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
             <h3 className="text-lg font-bold">Order status</h3>
             <div className="h-40 flex items-center">
                <PieChart width={150} height={150}><Pie data={[{value: 1}]} dataKey="value" innerRadius={40} outerRadius={60} fill="#FACC15" /></PieChart>
                <div className="bg-slate-100 px-4 py-2 rounded-full">Pending: 1</div>
             </div>
          </div>
          <div className="col-span-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
             <h3 className="text-lg font-bold">Order Areas</h3>
             <div className="w-full bg-rose-900 h-4 rounded-full mt-4"></div>
          </div>
        </div>
      </main>
    </div>
  );
};
