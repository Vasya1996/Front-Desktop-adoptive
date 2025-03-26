import { FC } from "react";
import { formatNumber } from "@/utils";

export interface Token {
  token_name: string;
  token_image_url: string;
  amount: string;
  decimals: string;
  usd_value: string;
}

interface TokenItemProps {
    token: Token;
}

export const TokenItem: FC<TokenItemProps> = ({ token }) => {
  return (
    <div className="grid grid-cols-3 items-center">
      <div className="flex items-center py-2">
        <div className="flex-shrink-0">
          <img
            src={token.token_image_url}
            alt={token.token_name}
            className="h-[30px] w-[30px] rounded-full"
          />
        </div>
        <span className="ml-[20px] text-xs text-white uppercase tracking-wider whitespace-nowrap">
          {token.token_name}
        </span>
      </div>
      <p className="py-2 text-xs text-white uppercase tracking-wider whitespace-nowrap">
        {formatNumber((+token.amount / Math.pow(10, +token.decimals)))}
      </p>
      <p className="py-2 text-xs text-white uppercase tracking-wider text-right whitespace-nowrap">
        ${formatNumber(parseFloat(token.usd_value), false)}
      </p>
    </div>
  );
};
