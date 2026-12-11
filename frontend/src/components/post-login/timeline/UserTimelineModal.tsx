import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { motion } from "framer-motion";
import { History } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface TimelineEntry {
  date: string;
  title: string;
  description: string;
  image: string;
  side: "left" | "right";
}

const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1544735716-392fe2489ffa?q=80&w=300&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?q=80&w=300&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=300&auto=format&fit=crop",
];

function TimelineCard({ date, title, description, image, side }: TimelineEntry) {
  const isLogoRight = side === "right";

  return (
    <div className="relative w-full min-h-[15vh] lg:min-h-[20vh] z-10 flex group">
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
        <motion.div
          initial={{ scale: 0 }}
          whileInView={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className="w-4 h-4 lg:w-5 lg:h-5 rounded-full bg-primary border-[3px] border-background ring-4 ring-primary/20 group-hover:bg-accent transition-colors duration-300"
        />
      </div>

      <div className="grid grid-cols-2 items-center w-full h-full gap-4 lg:gap-8">
        <div
          className={`flex ${
            isLogoRight
              ? "flex-col justify-center items-end text-right pr-4 lg:pr-8"
              : "justify-end items-center pr-4 lg:pr-8"
          }`}
        >
          {isLogoRight ? (
            <div className="flex flex-col gap-1">
              <span className="text-xs lg:text-sm text-muted-foreground font-medium uppercase tracking-wider">
                {date}
              </span>
              <h4 className="text-sm lg:text-lg font-bold text-foreground leading-tight">
                {title}
              </h4>
              <p className="text-xs lg:text-sm text-muted-foreground mt-1 line-clamp-2">
                {description}
              </p>
            </div>
          ) : (
            <div className="relative h-20 w-32 lg:h-32 lg:w-48 rounded-xl overflow-hidden shadow-md">
              <img src={image} alt={title} className="w-full h-full object-cover" />
            </div>
          )}
        </div>

        <div
          className={`flex ${
            isLogoRight
              ? "justify-start items-center pl-4 lg:pl-8"
              : "flex-col justify-center items-start text-left pl-4 lg:pl-8"
          }`}
        >
          {isLogoRight ? (
            <div className="relative h-20 w-32 lg:h-32 lg:w-48 rounded-xl overflow-hidden shadow-md">
              <img src={image} alt={title} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <span className="text-xs lg:text-sm text-muted-foreground font-medium uppercase tracking-wider">
                {date}
              </span>
              <h4 className="text-sm lg:text-lg font-bold text-foreground leading-tight">
                {title}
              </h4>
              <p className="text-xs lg:text-sm text-muted-foreground mt-1 line-clamp-2">
                {description}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function UserTimelineModal() {
  const { user } = useAuth();

  const timelineItems: TimelineEntry[] = (user?.activity || []).map(
    (act: Record<string, unknown>, idx: number) => ({
      date: String(act.bookingDate || act.timestamp || "Recent").slice(0, 10),
      title: String(act.trekLocation || "Trek Activity"),
      description: `Guide: ${String(act.guideName || "Local Guide")} · Escrow: ${String(
        act.escrowStatus || "Recorded"
      )}`,
      image: FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length],
      side: idx % 2 === 0 ? "left" : "right",
    })
  );

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#012c18] dark:text-zinc-200 transition-all duration-200 hover:bg-[#012c18]/10 dark:hover:bg-white/10 hover:translate-x-1 active:scale-[0.98]"
        >
          <History className="h-5 w-5 flex-shrink-0" />
          <span>My Timeline</span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[85vh] p-0 overflow-hidden bg-background border-border/50">
        <DialogHeader className="p-6 pb-2 border-b border-border/50 bg-secondary/20">
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <History className="w-6 h-6 text-primary" />
            Your Adventure Timeline
          </DialogTitle>
        </DialogHeader>

        <div className="relative w-full p-4 lg:p-8 bg-card/50 overflow-hidden">
          {timelineItems.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground text-sm">
              Your adventure timeline will automatically populate as you book guides and complete treks.
            </div>
          ) : (
            <>
              <div className="absolute left-1/2 top-10 bottom-10 w-px border-l-2 border-dashed border-border -translate-x-1/2 z-0" />
              <Carousel
                plugins={[Autoplay({ delay: 3500, stopOnInteraction: true })]}
                opts={{ align: "start", loop: timelineItems.length > 2 }}
                orientation="vertical"
                className="w-full"
              >
                <CarouselContent className="h-[55vh] -mt-2">
                  {timelineItems.map((item, i) => (
                    <CarouselItem key={`${item.title}-${i}`} className="pt-2 sm:basis-1/2 md:basis-1/3">
                      <TimelineCard {...item} />
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </Carousel>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default UserTimelineModal;
