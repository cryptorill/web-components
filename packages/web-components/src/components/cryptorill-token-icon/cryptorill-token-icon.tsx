import { Component, Host, h, Prop, State, Watch } from '@stencil/core';
import { getTokenIconSrc } from '../../core/services/token-icon.service';

/**
 * Cryptorill Token Icon Component
 * Displays a cryptocurrency icon with fallback to generated initials
 */

@Component({
  tag: 'cryptorill-token-icon',
  styleUrl: 'cryptorill-token-icon.css',
  shadow: true,
})
export class CryptorillTokenIcon {
  /**
   * Cryptocurrency symbol (e.g., 'BTC', 'ETH')
   */
  @Prop() symbol: string = '';

  /**
   * Size variant: 'sm' | 'md' | 'lg'
   */
  @Prop() size: 'sm' | 'md' | 'lg' = 'md';

  /**
   * Optional source URL for the icon image
   */
  @Prop() src: string | undefined;

  /**
   * Optional custom fallback text (defaults to first 2 characters of symbol)
   */
  @Prop() fallback: string | undefined;

  /**
   * Theme variant: 'dark' | 'light' | 'gradient'
   */
  @Prop() theme: 'dark' | 'light' | 'gradient' = 'dark';

  @State() imageError: boolean = false;

  @Watch('symbol')
  handleSymbolChange(): void {
    this.imageError = false;
  }

  @Watch('src')
  handleSrcChange(): void {
    this.imageError = false;
  }

  private get resolvedSrc(): string | undefined {
    return this.src || getTokenIconSrc(this.symbol);
  }

  private get displayFallback(): string {
    if (this.fallback) {
      return this.fallback.toUpperCase();
    }
    return this.symbol.slice(0, 2).toUpperCase();
  }

  private get initials(): string {
    return this.displayFallback;
  }

  private get backgroundColor(): string {
    // Generate a consistent color based on the symbol
    const colors = [
      '#f7931a', // Bitcoin orange
      '#627eea', // Ethereum blue
      '#26a17b', // Tether green
      '#345d9d', // BNB blue
      '#2775ca', // USDC blue
      '#23292f', // XRP black
      '#0033ad', // Cardano blue
      '#8247e5', // Polygon purple
      '#ff007a', // Uniswap pink
      '#2ab677', // Solana green
      '#15bdff', // Avalanche blue
      '#f05252', // Avalanche red (lightened so the initials clear 4.5:1)
    ];

    if (!this.symbol) {
      return '#64748b';
    }

    let hash = 0;
    for (let i = 0; i < this.symbol.length; i++) {
      hash = this.symbol.charCodeAt(i) + ((hash << 5) - hash);
    }

    return colors[Math.abs(hash) % colors.length];
  }

  /**
   * Pick the initials color with the higher contrast against the generated
   * background. A single fixed color cannot clear WCAG AA 4.5:1 across the
   * whole palette (some entries are mid-tone), so the fallback adapts.
   */
  private get textColor(): string {
    const hex = this.backgroundColor.replace('#', '');
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);

    const channel = (value: number): number => {
      const s = value / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };

    const luminance = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

    // Relative luminance of the two text colors: #0f172a and #f8fafc.
    const darkContrast = (luminance + 0.05) / 0.0591;
    const lightContrast = 1.01 / (luminance + 0.05);

    return lightContrast >= darkContrast ? '#f8fafc' : '#0f172a';
  }

  private handleImageError = (): void => {
    this.imageError = true;
  };

  render() {
    const sizeClass = `cr-token-icon--${this.size}`;
    const themeClass = `cr-token-icon--theme-${this.theme}`;
    const iconSrc = this.resolvedSrc;
    const hasImage = Boolean(iconSrc) && !this.imageError;

    return (
      <Host>
        <div
          class={`cryptorill-token-icon ${sizeClass} ${themeClass}`}
          style={!hasImage ? { backgroundColor: this.backgroundColor } : undefined}
          role="img"
          aria-label={`${this.symbol} icon`}
        >
          {hasImage ? (
            <img class="cr-token-icon__image" src={iconSrc} alt={this.symbol} onError={this.handleImageError} />
          ) : (
            <span class="cr-token-icon__initials" style={{ color: this.textColor }}>
              {this.initials}
            </span>
          )}
        </div>
      </Host>
    );
  }
}
