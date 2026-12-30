import React, { useMemo } from 'react';
import katex from 'katex';

interface MathBlockProps {
  latex: string;
  className?: string;
}

export const MathBlock: React.FC<MathBlockProps> = ({ latex, className = '' }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: true,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return '';
    }
  }, [latex]);

  if (!html) {
    return <span className={`font-mono text-sm ${className}`}>{latex}</span>;
  }

  return (
    <div
      className={`overflow-x-auto ${className}`}
      // Safe: output is exclusively produced by KaTeX with throwOnError: false from equation strings
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

interface MathInlineProps {
  latex: string;
  className?: string;
}

export const MathInline: React.FC<MathInlineProps> = ({ latex, className = '' }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: false,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return '';
    }
  }, [latex]);

  if (!html) {
    return <span className={`font-mono text-sm ${className}`}>{latex}</span>;
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

/**
 * Renders prose containing inline ($...$) and display ($$...$$) LaTeX segments via KaTeX.
 * Plain text segments are always rendered as React text nodes (never injected as raw HTML).
 */
export const MathText: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const parts = useMemo(() => {
    if (!text) return [];
    const tokens: Array<{ type: 'text' | 'inline' | 'display'; value: string }> = [];
    // Match $$...$$ first, then single $...$ (avoiding empty or escaped \$)
    const regex = /(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\\])+\$)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }
      const token = match[0];
      if (token.startsWith('$$') && token.endsWith('$$')) {
        tokens.push({ type: 'display', value: token.slice(2, -2).trim() });
      } else {
        tokens.push({ type: 'inline', value: token.slice(1, -1).trim() });
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      tokens.push({ type: 'text', value: text.slice(lastIndex) });
    }
    return tokens;
  }, [text]);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.type === 'text') {
          return <React.Fragment key={idx}>{part.value}</React.Fragment>;
        }
        if (part.type === 'display') {
          return <MathBlock key={idx} latex={part.value} className="my-2" />;
        }
        return <MathInline key={idx} latex={part.value} />;
      })}
    </span>
  );
};
