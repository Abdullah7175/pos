import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLocation } from "react-router-dom";

interface SEOManagerProps {
  title?: string;
  description?: string;
  keywords?: string[];
  ogImage?: string;
}

export function SEOManager({ title, description, keywords, ogImage }: SEOManagerProps) {
  const location = useLocation();
  
  const { data: seoData } = useQuery({
    queryKey: ["seo-metadata", location.pathname],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("seo_metadata")
        .select("*")
        .eq("page_route", location.pathname)
        .maybeSingle();

      return data;
    },
  });

  const pageTitle = title || seoData?.title || "FastBite Restaurant POS";
  const pageDescription =
    description ||
    seoData?.description ||
    "Enterprise restaurant management system with POS, KDS, inventory, and multi-branch support";
  const pageKeywords = keywords || seoData?.keywords || ["restaurant", "pos", "management", "fastbite"];
  const pageImage = ogImage || seoData?.og_image || "/icon-512.png";

  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      <meta name="keywords" content={pageKeywords.join(", ")} />
      
      {/* Open Graph */}
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:image" content={pageImage} />
      <meta property="og:type" content="website" />
      
      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
      <meta name="twitter:image" content={pageImage} />
      
      {/* Robots */}
      <meta name="robots" content={seoData?.robots_directive || "index, follow"} />
      
      {/* Canonical */}
      {seoData?.canonical_url && <link rel="canonical" href={seoData.canonical_url} />}
    </Helmet>
  );
}
