import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { GiCompass, GiMountains } from 'react-icons/gi';
import { TfiMapAlt } from 'react-icons/tfi';
import { MdTravelExplore } from 'react-icons/md';
import { Button } from '@/components/ui/button-slate';

const IconWrapper = ({
  children,
  delay,
}: {
  children: React.ReactNode;
  delay: number;
}) => (
  <motion.div
    className="text-[#EADED0] text-4xl md:text-6xl lg:text-7xl m-3 sm:m-4"
    initial={{ scale: 0, rotate: -180 }}
    animate={{ scale: 1, rotate: 0 }}
    transition={{ duration: 0.7, delay }}
  >
    {children}
  </motion.div>
);

export default function SplashScreen() {
  const navigate = useNavigate();
  const [stage, setStage] = useState<'loading' | 'welcome' | 'exiting'>('loading');

  useEffect(() => {
    if (stage === 'loading') {
      const timer = setTimeout(() => setStage('welcome'), 1400);
      return () => clearTimeout(timer);
    }
    if (stage === 'welcome') {
      const timer = setTimeout(() => setStage('exiting'), 1400);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => navigate('/welcome', { replace: true }), 450);
    return () => clearTimeout(timer);
  }, [stage, navigate]);

  return (
    <div className="relative min-h-screen bg-[#112c1d] text-[#EADED0] flex items-center justify-center overflow-hidden px-4">
      <button
        type="button"
        onClick={() => navigate('/welcome', { replace: true })}
        className="absolute top-6 right-6 z-20 px-4 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase border border-[#EADED0]/30 text-[#EADED0]/80 hover:bg-[#EADED0] hover:text-[#112c1d] transition-colors"
      >
        Skip
      </button>

      <AnimatePresence mode="wait">
        {stage === 'loading' && (
          <motion.div
            key="loading"
            className="flex flex-wrap justify-center items-center text-center max-w-2xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <IconWrapper delay={0.05}><GiCompass size={48} /></IconWrapper>
            <IconWrapper delay={0.15}><GiMountains size={48} /></IconWrapper>
            <IconWrapper delay={0.25}><MdTravelExplore size={48} /></IconWrapper>
            <IconWrapper delay={0.35}><TfiMapAlt size={48} /></IconWrapper>

            <motion.h1
              className="w-full text-center text-3xl md:text-4xl lg:text-5xl font-bold mt-6"
              initial={{ y: -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25 }}
            >
              Adventurer
            </motion.h1>
            <motion.p
              className="text-base md:text-xl lg:text-2xl mt-3 text-[#EADED0]/80"
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              Your gateway to unforgettable journeys
            </motion.p>
          </motion.div>
        )}

        {stage === 'welcome' && (
          <motion.div
            key="welcome"
            className="text-center max-w-xl"
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.4 }}
          >
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Welcome to Adventurer</h1>
            <p className="text-xl md:text-2xl mb-6 text-[#EADED0]/85">Explore. Dream. Discover.</p>
            <Button
              variant="outline"
              className="bg-[#112c1d] text-[#EADED0] border-[#EADED0] hover:bg-[#EADED0] hover:text-[#112c1d]"
              onClick={() => navigate('/welcome', { replace: true })}
            >
              Start Your Journey
            </Button>
          </motion.div>
        )}

        {stage === 'exiting' && (
          <motion.div
            key="exit"
            className="absolute inset-0 bg-[#112c1d]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
