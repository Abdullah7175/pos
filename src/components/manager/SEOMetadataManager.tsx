import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Search, Edit, Save, Plus } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export function SEOMetadataManager() {
  const { toast } = useToast();
  const [selectedPage, setSelectedPage] = useState<any>(null);
  const [editing, setEditing] = useState(false);

  const { data: pages, refetch } = useQuery({
    queryKey: ["seo-pages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("seo_metadata")
        .select("*")
        .order("page_route");

      if (error) throw error;
      return data;
    },
  });

  const handleSave = async () => {
    if (!selectedPage) return;

    const { error } = await supabase
      .from("seo_metadata")
      .update({
        title: selectedPage.title,
        description: selectedPage.description,
        keywords: selectedPage.keywords,
        robots_directive: selectedPage.robots_directive,
        last_updated: new Date().toISOString(),
      })
      .eq("id", selectedPage.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "SEO metadata updated" });
      setEditing(false);
      refetch();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            SEO Metadata Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Pages</Label>
              {pages?.map((page) => (
                <div
                  key={page.id}
                  className={`p-3 border rounded-lg cursor-pointer hover:bg-accent ${
                    selectedPage?.id === page.id ? "bg-accent" : ""
                  }`}
                  onClick={() => {
                    setSelectedPage(page);
                    setEditing(false);
                  }}
                >
                  <div className="font-semibold">{page.page_route}</div>
                  <div className="text-sm text-muted-foreground truncate">{page.title}</div>
                  <Badge
                    variant={page.robots_directive === "index, follow" ? "default" : "secondary"}
                    className="mt-2"
                  >
                    {page.robots_directive}
                  </Badge>
                </div>
              ))}
            </div>

            <div>
              {selectedPage ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Page: {selectedPage.page_route}</h3>
                    {!editing ? (
                      <Button size="sm" onClick={() => setEditing(true)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Button>
                    ) : (
                      <Button size="sm" onClick={handleSave}>
                        <Save className="mr-2 h-4 w-4" />
                        Save
                      </Button>
                    )}
                  </div>

                  <div>
                    <Label>Title</Label>
                    <Input
                      value={selectedPage.title}
                      onChange={(e) =>
                        setSelectedPage({ ...selectedPage, title: e.target.value })
                      }
                      disabled={!editing}
                    />
                  </div>

                  <div>
                    <Label>Description</Label>
                    <Textarea
                      value={selectedPage.description}
                      onChange={(e) =>
                        setSelectedPage({ ...selectedPage, description: e.target.value })
                      }
                      disabled={!editing}
                      rows={4}
                    />
                  </div>

                  <div>
                    <Label>Keywords (comma-separated)</Label>
                    <Input
                      value={selectedPage.keywords?.join(", ")}
                      onChange={(e) =>
                        setSelectedPage({
                          ...selectedPage,
                          keywords: e.target.value.split(",").map((k) => k.trim()),
                        })
                      }
                      disabled={!editing}
                    />
                  </div>

                  <div>
                    <Label>Robots Directive</Label>
                    <Input
                      value={selectedPage.robots_directive}
                      onChange={(e) =>
                        setSelectedPage({ ...selectedPage, robots_directive: e.target.value })
                      }
                      disabled={!editing}
                    />
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  Select a page to view and edit SEO metadata
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
