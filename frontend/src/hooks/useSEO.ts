import { useEffect } from 'react';

export interface SEOProps {
  title: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogUrl?: string;
  noindex?: boolean;
}

const DEFAULT_OG_IMAGE =
  'https://adventurer-travel.vercel.app/assets/BrandLogos/Adventurer/Adventurer.jpg';

export function useSEO({
  title,
  description,
  keywords,
  canonical,
  ogTitle,
  ogDescription,
  ogImage,
  ogUrl,
  noindex,
}: SEOProps) {
  useEffect(() => {
    const formattedTitle = title
      ? /adventurer/i.test(title)
        ? title
        : `${title} | ADVENTURER`
      : 'ADVENTURER | Explore Trekking & Adventure Travels';

    document.title = formattedTitle;

    const updateMetaTag = (name: string, content: string, isProperty = false) => {
      const attribute = isProperty ? 'property' : 'name';
      let tag = document.querySelector(`meta[${attribute}="${name}"]`);
      if (content) {
        if (!tag) {
          tag = document.createElement('meta');
          tag.setAttribute(attribute, name);
          document.head.appendChild(tag);
        }
        tag.setAttribute('content', content);
      } else if (tag) {
        tag.remove();
      }
    };

    const resolvedDescription =
      description ||
      'Discover stunning trekking trails, connect with certified local guides, and explore seasonal travel destinations.';
    const resolvedImage = ogImage || DEFAULT_OG_IMAGE;

    updateMetaTag('description', resolvedDescription);
    updateMetaTag(
      'keywords',
      keywords ||
        'trekking, adventure, hiking trails, travel guides, escrow booking, seasonal travel'
    );
    updateMetaTag('robots', noindex ? 'noindex, nofollow' : 'index, follow');

    updateMetaTag('og:title', ogTitle || formattedTitle, true);
    updateMetaTag('og:description', ogDescription || resolvedDescription, true);
    updateMetaTag('og:image', resolvedImage, true);
    updateMetaTag('og:url', ogUrl || window.location.href, true);

    updateMetaTag('twitter:title', ogTitle || formattedTitle);
    updateMetaTag('twitter:description', ogDescription || resolvedDescription);
    updateMetaTag('twitter:image', resolvedImage);

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    const canonicalUrl = canonical || window.location.href;
    if (canonicalUrl) {
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute('href', canonicalUrl);
    } else if (canonicalLink) {
      canonicalLink.remove();
    }
  }, [title, description, keywords, canonical, ogTitle, ogDescription, ogImage, ogUrl, noindex]);
}

export default useSEO;
