import { FC, useMemo } from "react";
import { TokenItem, Token } from "./TokenItem";

interface TokenListProps {
  title: string;
  tokens: Token[];
}

export const TokenList: FC<TokenListProps> = ({ title, tokens }) => {
  const filteredToken = useMemo(() => (tokens ?? []).filter(token => parseFloat(token.usd_value) > 0), [tokens])
  
  if(filteredToken.length === 0) {
    return null;
  }

  return (
    <div className="mt-4">
      <div className="grid grid-cols-12">
        <p className="col-span-5 py-2 text-xs font-medium text-[#9CA3AF] uppercase tracking-wider whitespace-nowrap">
          {title}
        </p>
        <p className="col-span-4 py-2 text-xs font-medium text-[#9CA3AF] uppercase tracking-wider whitespace-nowrap">
          AMOUNT
        </p>
        <p className="col-span-3 py-2 text-xs font-medium text-[#9CA3AF] uppercase tracking-wider text-right whitespace-nowrap">
          USD VALUE
        </p>
      </div>
      {filteredToken
        .sort((a, b) => parseFloat(b.usd_value) - parseFloat(a.usd_value))
        .map(token => (
          <TokenItem key={token.token_name} token={token} />
      ))}
    </div>
  );
};
