import * as React from "react";
import { Link } from "react-router-dom";
import { IoHome, IoLogIn } from "react-icons/io5";
import { FaSearchLocation, FaStar, FaHandshake } from "react-icons/fa";
import {
  RiMessage3Fill,
  RiAccountPinBoxFill,
  RiCalendarScheduleFill,
  RiContactsFill,
} from "react-icons/ri";
import { TbTrekking, TbSocial } from "react-icons/tb";
import { FaMagnifyingGlassLocation } from "react-icons/fa6";
import { MdGroups2, MdLanguage } from "react-icons/md";
import { cn } from "@/lib/utils";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import GoogleTranslate from "@/components/common/LanguageSwitcher";
import { useAuth } from "@/contexts/AuthContext";

const components: {
  title: string;
  subtitle: string;
  href: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    title: "Travel Blogs",
    subtitle: "Stories & Field Notes",
    href: "/blogs",
    description:
      "Read trail journals, seasonal guides, and community stories from treks across India.",
    icon: <RiMessage3Fill />,
  },
  {
    title: "Travel Places",
    subtitle: "Seasonal Destinations",
    href: "/destinations",
    description:
      "Explore curated forts, waterfalls, beaches, wildlife sanctuaries, and solo trails.",
    icon: <FaMagnifyingGlassLocation />,
  },
  {
    title: "Travel Tips",
    subtitle: "Adventure Playbook",
    href: "/tips",
    description:
      "Essential packing checklists, trail safety guidelines, and budget planning advice.",
    icon: <FaStar />,
  },
  {
    title: "Weather Forecast",
    subtitle: "Live Trail Conditions",
    href: "https://weather-forecast-six-theta.vercel.app/",
    description:
      "Check temperature, rainfall, and wind forecasts before heading out on your trek.",
    icon: <FaStar />,
  },
];

export function NavigationMenuDemo() {
  const [isScrolled, setIsScrolled] = React.useState(false);
  const { authState } = useAuth();

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-40 transition-all duration-300 ease-in-out",
        isScrolled
          ? "bg-[#012c18]/95 backdrop-blur-md shadow-xl shadow-black/40"
          : "bg-[#012c18]/80 backdrop-blur-sm"
      )}
    >
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center py-3">
          <Link to="/welcome" className="text-2xl font-bold shrink-0">
            <img
              src="https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778055969/adventurer_assets_migration/images/Adventurer_yellow_wrya5w.png"
              alt="ADVENTURER"
              className="h-12 md:h-16 w-auto"
            />
          </Link>

          <nav className="hidden lg:block" aria-label="Main navigation">
            <NavigationMenu>
              <NavigationMenuList>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link to="/welcome" className={navigationMenuTriggerStyle()}>
                      <IoHome className="mr-2" />
                      HOME
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuTrigger>
                    <FaStar className="mr-2" /> FEATURES
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                      {components.map((component) => (
                        <ListItem key={component.title} title={component.title} to={component.href}>
                          <span className="flex items-center font-medium text-foreground mb-1">
                            <span className="mr-2">{component.icon}</span>
                            <span>{component.subtitle}</span>
                          </span>
                          <span className="block">{component.description}</span>
                        </ListItem>
                      ))}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuTrigger>
                    <FaSearchLocation className="mr-2" />
                    EXPLORE MORE
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <ul className="grid gap-3 p-4 md:w-[400px] lg:w-[500px] lg:grid-cols-[.75fr_1fr]">
                      <li className="row-span-3">
                        <NavigationMenuLink asChild>
                          <Link
                            to={authState === "authenticated" ? "/explore" : "/login"}
                            className="flex h-full w-full select-none flex-col justify-end rounded-md bg-gradient-to-b from-muted/50 to-muted p-6 no-underline outline-none focus:shadow-md"
                          >
                            <div className="mb-2 mt-4 text-lg font-medium flex items-center gap-2">
                              <TbSocial /> Travel Social
                            </div>
                            <p className="text-sm leading-tight text-muted-foreground">
                              Log in to experience community trails, escrow bookings, and certified local guides.
                            </p>
                          </Link>
                        </NavigationMenuLink>
                      </li>
                      <ListItem
                        to={authState === "authenticated" ? "/profile" : "/login"}
                        title="Personalized Account"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <RiAccountPinBoxFill className="text-foreground shrink-0" />
                          Tailored trek recommendations and trip history.
                        </span>
                      </ListItem>
                      <ListItem
                        to={authState === "authenticated" ? "/marketplace" : "/login"}
                        title="Verified Local Guides"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <FaHandshake className="text-foreground shrink-0" />
                          Connect with trusted guides and fellow adventure travelers.
                        </span>
                      </ListItem>
                      <ListItem
                        to={authState === "authenticated" ? "/treks" : "/login"}
                        title="Escrow Trip Bookings"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <RiCalendarScheduleFill className="text-foreground shrink-0" />
                          Book curated treks with transparent escrow protection.
                        </span>
                      </ListItem>
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link to="/about" className={navigationMenuTriggerStyle()}>
                      <MdGroups2 className="mr-2" /> ABOUT US
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link to="/contact" className={navigationMenuTriggerStyle()}>
                      <RiContactsFill className="mr-2" /> CONTACT US
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    {authState === "authenticated" ? (
                      <Link to="/explore" className={navigationMenuTriggerStyle()}>
                        <IoHome className="mr-2" /> DASHBOARD
                      </Link>
                    ) : (
                      <Link to="/login" className={navigationMenuTriggerStyle()}>
                        <IoLogIn className="mr-2" /> LOGIN
                      </Link>
                    )}
                  </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <div className={cn(navigationMenuTriggerStyle(), "cursor-pointer px-3 flex items-center")}>
                    <MdLanguage className="mr-2 text-lg" />
                    <GoogleTranslate />
                  </div>
                </NavigationMenuItem>
              </NavigationMenuList>
            </NavigationMenu>
          </nav>

          {/* Mobile Drawer */}
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden bg-white/10 border-white/20 text-white hover:bg-white/20"
                aria-label="Open navigation menu"
              >
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] z-50 sm:w-[360px]">
              <nav className="flex flex-col space-y-4 mt-6" aria-label="Mobile navigation">
                <Link to="/welcome" className="flex items-center space-x-2 font-medium hover:text-emerald-700">
                  <IoHome />
                  <span>HOME</span>
                </Link>
                <Link to="/destinations" className="flex items-center space-x-2 font-medium hover:text-emerald-700">
                  <FaMagnifyingGlassLocation />
                  <span>DESTINATIONS</span>
                </Link>
                <Link to="/blogs" className="flex items-center space-x-2 font-medium hover:text-emerald-700">
                  <TbTrekking />
                  <span>BLOGS</span>
                </Link>
                <Link to="/tips" className="flex items-center space-x-2 font-medium hover:text-emerald-700">
                  <FaStar />
                  <span>TRAVEL TIPS</span>
                </Link>
                <a
                  href="https://weather-forecast-six-theta.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 font-medium hover:text-emerald-700"
                >
                  <FaStar />
                  <span>WEATHER FORECAST</span>
                </a>
                <Link to="/about" className="flex items-center space-x-2 font-medium hover:text-emerald-700">
                  <MdGroups2 />
                  <span>ABOUT US</span>
                </Link>
                <Link to="/contact" className="flex items-center space-x-2 font-medium hover:text-emerald-700">
                  <RiContactsFill />
                  <span>CONTACT US</span>
                </Link>
                {authState === "authenticated" ? (
                  <Link to="/explore" className="flex items-center space-x-2 font-semibold text-emerald-800">
                    <IoHome />
                    <span>DASHBOARD</span>
                  </Link>
                ) : (
                  <Link to="/login" className="flex items-center space-x-2 font-semibold text-emerald-800">
                    <IoLogIn />
                    <span>LOGIN</span>
                  </Link>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

type ListItemProps = {
  className?: string;
  title: string;
  to: string;
  children: React.ReactNode;
};

const ListItem = React.forwardRef<HTMLAnchorElement, ListItemProps>(
  ({ className, title, to, children }, ref) => {
    const isExternal = to.startsWith("http://") || to.startsWith("https://");
    const linkClasses = cn(
      "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
      className
    );

    return (
      <li>
        <NavigationMenuLink asChild>
          {isExternal ? (
            <a
              ref={ref}
              href={to}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClasses}
            >
              <div className="text-sm font-medium leading-none">{title}</div>
              <div className="line-clamp-2 text-sm leading-snug text-muted-foreground mt-1">
                {children}
              </div>
            </a>
          ) : (
            <Link ref={ref} to={to} className={linkClasses}>
              <div className="text-sm font-medium leading-none">{title}</div>
              <div className="line-clamp-2 text-sm leading-snug text-muted-foreground mt-1">
                {children}
              </div>
            </Link>
          )}
        </NavigationMenuLink>
      </li>
    );
  }
);
ListItem.displayName = "ListItem";
