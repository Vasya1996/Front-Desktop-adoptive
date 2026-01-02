import React, { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { Market } from '@/pages/TraderStrategy/TraderStrategy';
import { useQuery } from '@tanstack/react-query';
import { TradingViewChart } from '@/components/TradingViewChart';
import { MarketSelector } from './MarketSelector';

interface StrategyChartProps {
  strategyId?: string;
}


const ActionButtons = styled(Box)({
  display: 'flex',
  gap: '16px',
  marginBottom: '24px',
  marginTop: '20px',
});

const LongButton = styled(Box)({
  flex: 1,
  height: '43px',
  backgroundColor: '#00B92D',
  color: 'white',
  borderRadius: '15px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  fontSize: '16px',
  '@media (hover: hover)': {
    '&:hover': {
      backgroundColor: '#388E3C'
    }
  }
});

const ShortButton = styled(Box)({
  flex: 1,
  height: '43px',
  backgroundColor: '#FF3333',
  color: 'white',
  borderRadius: '15px',
  display: 'flex',
  fontSize: '16px',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  '@media (hover: hover)': {
    '&:hover': {
      backgroundColor: '#d32f2f'
    }
  }
});

export const StrategyChart: React.FC<StrategyChartProps> = ({ strategyId }) => {
  const navigate = useNavigate();
  
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [inputDisplayValue, setInputDisplayValue] = useState('');

  // Markets list query
  const { data: markets = [] } = useQuery<Market[]>({
    queryKey: ['markets'],
    queryFn: async () => {
      const response = await fetch('https://api5.storm.tg/api/markets');
      return response.json();
    },
    refetchInterval: 15000,
    refetchOnMount: true,
  });


  React.useEffect(() => {
    if (markets.length && !selectedMarket) {
      let defaultMarket = markets.find(m => 
        m.config?.baseAsset === 'TON' && 
        m.config?.quoteAsset === 'USD' &&
        m.config.settlementToken === 'TON'
      );
      
      if (!defaultMarket) {
        defaultMarket = markets.find(m => 
          m.config?.baseAsset === 'TON' &&
          m.config.settlementToken === 'TON'
        );
      }
      
      if (!defaultMarket) {
        defaultMarket = markets.find(m => m.config.settlementToken === 'TON');
      }
      
      if (defaultMarket) {
        setSelectedMarket(defaultMarket);
        setInputDisplayValue(`${defaultMarket.config.baseAsset} ${defaultMarket.config.quoteAsset}`);
      }
    }
  }, [markets, selectedMarket]);

  // Market data query
  const { data: marketData } = useQuery({
    queryKey: ['marketData', selectedMarket?.config.address],
    queryFn: async () => {
      if (!selectedMarket) return null;
      const response = await fetch(`https://api5.storm.tg/api/markets/${selectedMarket.config.address}`);
      const data = await response.json();
      
      let rawVolume = data.change?.quoteVolume || data.change?.baseVolume || 0;
      rawVolume = rawVolume / 1e9;
      const volume = isNaN(rawVolume) ? 0 : rawVolume;
      
      // Parse price from amm.indexPrice (convert from nano units)
      const price = data.amm?.indexPrice ? data.amm.indexPrice / 1e9 : 
                   data.indexPrice ? data.indexPrice / 1e9 : 
                   data.price ? data.price : 0;
      
      // Parse funding rate from incentive section (convert from basis points to percentage)
      const funding = data.incentive?.longFundingRate ? data.incentive.longFundingRate / 10000000 : 
                     data.amm?.longFundingRate ? data.amm.longFundingRate / 10000000 :
                     data.amm?.shortFundingRate ? data.amm.shortFundingRate / 10000000 : 0;
      
      // Parse next funding time
      const nextFundingTime = data.amm?.nextFundingBlock ? 
        Math.floor(new Date(data.amm.nextFundingBlock).getTime() / 1000) : 0;
      
      console.log('Parsed market data:', { price, volume, funding, nextFundingTime });
      
      return {
        price: price,
        volume: volume,
        funding: funding,
        nextFundingTime: nextFundingTime
      };
    },
    enabled: !!selectedMarket,
    refetchInterval: 5000,
    staleTime: 2000,
  });


  const handleMarketSelect = (market: Market) => {
    setSelectedMarket(market);
    setInputDisplayValue(`${market.config.baseAsset} ${market.config.quoteAsset}`);
  };

  const handleSearchChange = (value: string) => {
    setInputDisplayValue(value);
  };

  // Position handlers
  const handlePositionOpen = (side: 'long' | 'short') => {
    if (!selectedMarket) return;
    navigate('/social-trade/open-position', { 
      state: { 
        type: side,
        market: selectedMarket, 
        isCreator: true,
        id: strategyId
      } 
    });
  };


  return (
    <div id="chart-container" style={{ height: '360px', overflow: 'hidden' }} className="mt-auto relative p-[16px] pb-0 bg-[#222222]">
      <MarketSelector
        selectedMarket={selectedMarket}
        inputDisplayValue={inputDisplayValue}
        markets={markets}
        onMarketSelect={handleMarketSelect}
        onSearchChange={handleSearchChange}
        onInputDisplayChange={setInputDisplayValue}
        placeholder="Token name or ticker"
      />

      {/* TradingViewChart */}
      <Box sx={{ marginBottom: '16px' }}>
        {selectedMarket ? (
          <TradingViewChart 
            symbol={selectedMarket.config.baseAsset} 
            height={307}
            marketData={marketData ? {
              price: marketData.price || 0,
              volume: marketData.volume || 0,
              funding: marketData.funding || 0,
              nextFundingTime: marketData.nextFundingTime || 0
            } : {
              price: 0,
              volume: 0,
              funding: 0,
              nextFundingTime: 0
            }}
          />
        ) : (
          <Box 
            sx={{ 
              height: 307, 
              backgroundColor: '#1a1a1a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Typography sx={{ color: '#A3A3A3' }}>Loading chart...</Typography>
          </Box>
        )}
      </Box>

      {/* Action Buttons */}
      <ActionButtons>
        <LongButton onClick={() => handlePositionOpen('long')}>LONG</LongButton>
        <ShortButton onClick={() => handlePositionOpen('short')}>SHORT</ShortButton>
      </ActionButtons>

    </div>
  );
};
