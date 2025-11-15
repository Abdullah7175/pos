import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLocation } from "react-router-dom";

interface SEOManagerProps {
  title?: string;
  description?: string;
  keywords?: string[];
  ogImage?: string;
  structuredData?: object;
}

export function SEOManager({ title, description, keywords, ogImage, structuredData }: SEOManagerProps) {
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

  const pageTitle = title || seoData?.title || "FastBite POS - Inventor Design Studio | Enterprise Restaurant Management";
  const pageDescription =
    description ||
    seoData?.description ||
    "Professional multi-branch restaurant POS system by Inventor Design Studio with comprehensive inventory, analytics, KDS, and customer loyalty management";
  const pageKeywords = keywords || seoData?.keywords || ["restaurant pos", "inventor design studio", "fastbite", "kds", "inventory management", "multi-branch pos"];
  const pageImage = ogImage || seoData?.og_image || "/icon-512.png";
  
  // Default structured data for Organization
  const defaultStructuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "FastBite POS",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Web",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "creator": {
      "@type": "Organization",
      "name": "Inventor Design Studio",
      "url": "https://yourdomain.com"
    },
    "description": pageDescription,
    "featureList": [
      "Point of Sale System",
      "Kitchen Display System",
      "Inventory Management",
      "Multi-Branch Support",
      "Customer Loyalty Program",
      "Analytics & Reporting",
      "Employee Management"
    ]
  };

  const finalStructuredData = structuredData || defaultStructuredData;
  const currentUrl = `https://yourdomain.com${location.pathname}`;

  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      <meta name="keywords" content={pageKeywords.join(", ")} />
      
      {/* Canonical URL */}
      <link rel="canonical" href={seoData?.canonical_url || currentUrl} />
      
      {/* Open Graph */}
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:image" content={pageImage} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={currentUrl} />
      <meta property="og:site_name" content="FastBite POS by Inventor Design Studio" />
      
      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
      <meta name="twitter:image" content={pageImage} />
      <meta name="twitter:creator" content="@InventorDesignStudio" />
      
      {/* Additional SEO */}
      <meta name="robots" content={seoData?.robots_directive || "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"} />
      <meta name="author" content="Inventor Design Studio" />
      <meta name="publisher" content="Inventor Design Studio" />
      <meta name="language" content="English" />
      <meta name="revisit-after" content="7 days" />
      
      {/* Structured Data JSON-LD */}
      <script type="application/ld+json">
        {JSON.stringify(finalStructuredData)}
      </script>
    </Helmet>
  );
}
