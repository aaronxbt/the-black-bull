import { ArrowDown, ArrowUpRight, CirclePlay, Radio, Shield } from 'lucide-react';
import { motion } from 'motion/react';

const TOKEN_ADDRESS = '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump';

export default function LandingPage() {
  return (
    <section className="hero-shell" id="landing-hero">
      <div className="hero-grid">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
        >
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            THE COMMUNITY ARCADE
          </div>
          <h1>
            PLAY YOUR
            <br />
            <span>OWN GAME.</span>
          </h1>
          <p className="hero-description">
            A home for the $ANSEM community. Take a quick run in the arcade,
            explore public token data, and find the community—without connecting
            a wallet.
          </p>
          <div className="hero-actions">
            <a className="button-primary" href="#minigame-container">
              <CirclePlay size={18} />
              Play the arcade
            </a>
            <a className="button-secondary" href="#market-watch">
              Explore token data
              <ArrowDown size={16} />
            </a>
          </div>
          <div className="hero-safety">
            <Shield size={16} />
            <span>Read-only tools. No wallet connection or transaction signing.</span>
          </div>
        </motion.div>

        <motion.div
          className="hero-art"
          initial={{ opacity: 0, scale: 0.96, rotate: 2 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.65, delay: 0.12 }}
          aria-label="Illustrated Black Bull arcade emblem"
          role="img"
        >
          <div className="hero-art-ring hero-art-ring-outer" />
          <div className="hero-art-ring hero-art-ring-inner" />
          <div className="hero-art-label">BULL RUN / 001</div>
          <div className="bull-mark" aria-hidden="true">
            <span className="bull-horn bull-horn-left" />
            <span className="bull-horn bull-horn-right" />
            <span className="bull-head">
              <span className="bull-eye bull-eye-left" />
              <span className="bull-eye bull-eye-right" />
              <span className="bull-muzzle" />
            </span>
          </div>
          <div className="hero-art-caption">
            <span><Radio size={13} /> COMMUNITY BUILT</span>
            <span>ANSEM <ArrowUpRight size={13} /></span>
          </div>
          <span className="hero-art-star hero-art-star-one">✳</span>
          <span className="hero-art-star hero-art-star-two">✳</span>
        </motion.div>
      </div>

      <div className="hero-bottom">
        <span>BUILT FOR PLAY. OPEN TO EVERYONE.</span>
        <a
          href={`https://solscan.io/token/${TOKEN_ADDRESS}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          VIEW TOKEN ON SOLSCAN <ArrowUpRight size={13} />
        </a>
      </div>
    </section>
  );
}
