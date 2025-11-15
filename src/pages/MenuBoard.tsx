import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LiveChat } from "@/components/chat/LiveChat";

export default function MenuBoard() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("active", true)
        .order("display_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: menuItems = [] } = useQuery({
    queryKey: ["menu-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, categories(*)")
        .eq("active", true)
        .order("display_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: promotions = [] } = useQuery({
    queryKey: ["active-promotions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("promotions")
        .select("*")
        .eq("active", true)
        .gte("end_date", new Date().toISOString())
        .lte("start_date", new Date().toISOString());
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-6xl font-bold text-primary mb-2">Our Menu</h1>
          <p className="text-2xl text-muted-foreground">Fresh & Delicious</p>
        </div>
        <div className="text-right">
          <div className="text-5xl font-bold">
            {currentTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
          <div className="text-xl text-muted-foreground">
            {currentTime.toLocaleDateString([], {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </div>
        </div>
      </div>

      {/* Promotions Banner */}
      {promotions.length > 0 && (
        <div className="mb-8 p-6 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground rounded-lg">
          <h2 className="text-3xl font-bold mb-2">Special Offers!</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {promotions.slice(0, 3).map((promo) => (
              <div key={promo.id} className="bg-white/10 p-4 rounded-lg backdrop-blur">
                <h3 className="text-xl font-bold">{promo.name}</h3>
                <p className="text-sm opacity-90">{promo.description}</p>
                <p className="text-2xl font-bold mt-2">
                  {promo.promotion_type === "percentage" ? `${promo.discount_value}% OFF` : `Rs. ${promo.discount_value} OFF`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Menu by Category */}
      {categories.map((category) => {
        const items = menuItems.filter((item) => item.category_id === category.id);
        if (items.length === 0) return null;

        return (
          <div key={category.id} className="mb-12">
            <div className="flex items-center gap-4 mb-6">
              <div
                className="w-2 h-12 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              <h2 className="text-4xl font-bold">{category.name}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {items.map((item) => (
                <Card
                  key={item.id}
                  className="overflow-hidden hover:shadow-2xl transition-shadow duration-300"
                >
                  {item.image_url && (
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <Badge
                        className="absolute top-3 right-3 text-lg px-3 py-1"
                        style={{ backgroundColor: category.color }}
                      >
                        Rs. {item.base_price}
                      </Badge>
                    </div>
                  )}
                  <div className="p-6">
                    <h3 className="text-2xl font-bold mb-2">{item.name}</h3>
                    {!item.image_url && (
                      <p className="text-3xl font-bold text-primary">
                        Rs. {item.base_price}
                      </p>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        );
      })}

      {/* Live Chat Support */}
      <LiveChat senderType="customer" />
    </div>
  );
}
