import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles, Loader2, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SEOGeneratorProps {
  menuItemId: string;
  menuItemName: string;
}

export function SEOGenerator({ menuItemId, menuItemName }: SEOGeneratorProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [seoContent, setSeoContent] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  const generateSEO = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-seo", {
        body: { menuItemId },
      });

      if (error) throw error;

      setSeoContent(data);
      toast({
        title: "SEO Content Generated",
        description: "AI has created optimized content for this menu item",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to generate SEO content",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Copied", description: "Content copied to clipboard" });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI SEO Generator for "{menuItemName}"
          </CardTitle>
          <Button onClick={generateSEO} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate SEO Content
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {seoContent ? (
          <>
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Meta Title</Label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => copyToClipboard(seoContent.metaTitle)}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <Input value={seoContent.metaTitle} readOnly />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Meta Description</Label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => copyToClipboard(seoContent.metaDescription)}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <Textarea value={seoContent.metaDescription} readOnly rows={3} />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Full Description</Label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => copyToClipboard(seoContent.description)}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <Textarea value={seoContent.description} readOnly rows={5} />
            </div>

            <div>
              <Label>Keywords</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {seoContent.keywords.map((keyword: string, index: number) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Click "Generate SEO Content" to create AI-optimized descriptions</p>
            <p className="text-sm mt-2">
              Perfect for search engines and attracting customers
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
