import { Link } from "wouter";
import { Package } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-card border-t border-border mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-primary rounded-md flex items-center justify-center">
                <Package className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-lg">ShopEase</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Your one-stop destination for quality products at great prices.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-3 text-foreground">Shop</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/products" className="hover:text-foreground transition-colors">All Products</Link></li>
              <li><Link href="/products?category=electronics" className="hover:text-foreground transition-colors">Electronics</Link></li>
              <li><Link href="/products?category=clothing" className="hover:text-foreground transition-colors">Clothing</Link></li>
              <li><Link href="/products?category=books" className="hover:text-foreground transition-colors">Books</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-3 text-foreground">Account</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/login" className="hover:text-foreground transition-colors">Login</Link></li>
              <li><Link href="/register" className="hover:text-foreground transition-colors">Register</Link></li>
              <li><Link href="/orders" className="hover:text-foreground transition-colors">My Orders</Link></li>
              <li><Link href="/cart" className="hover:text-foreground transition-colors">Cart</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-3 text-foreground">Support</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><span className="hover:text-foreground transition-colors cursor-default">Help Center</span></li>
              <li><span className="hover:text-foreground transition-colors cursor-default">Returns</span></li>
              <li><span className="hover:text-foreground transition-colors cursor-default">Track Order</span></li>
              <li><span className="hover:text-foreground transition-colors cursor-default">Contact Us</span></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} ShopEase. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Built with React, Express & PostgreSQL
          </p>
        </div>
      </div>
    </footer>
  );
}
