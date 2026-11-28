// Original decorative SVG distortion, written for this app. The technique
// (feTurbulence + feDisplacementMap) is a common web liquid-glass approach
// documented by the Vue experiment and kube.io article credited in
// THIRD_PARTY_NOTICES.md; no source code was copied.
export default function LiquidBackdrop() {
  return (
    <svg className="lg-defs" aria-hidden="true" focusable="false" width="0" height="0">
      <defs>
        <filter id="lg-wobble" x="-35%" y="-35%" width="170%" height="170%" colorInterpolationFilters="sRGB">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.009 0.014"
            numOctaves="2"
            seed="7"
            result="noise"
          >
            <animate
              attributeName="baseFrequency"
              values="0.009 0.014;0.013 0.009;0.009 0.014"
              dur="16s"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="24"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  )
}
