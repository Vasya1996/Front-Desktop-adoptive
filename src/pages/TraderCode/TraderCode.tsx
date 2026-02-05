import React, { useState, useRef, useEffect } from 'react';
import { Box, Typography, Button, TextField, Link, Container, Paper } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { postEvent } from '@telegram-apps/sdk';
import { TwitterIcon } from '@/components/icons';
import { toast } from 'react-hot-toast';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { useUtils } from '@telegram-apps/sdk-react';
import { TRUST_API } from '@/api/trustApi';

const TraderCode: React.FC = () => {
  const navigate = useNavigate();
  const utils = useUtils(); // Initialize utilities

  const [code, setCode] = useState(['', '', '', '']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  
  // Инициализация массива ссылок на поля ввода
  useEffect(() => {
    inputRefs.current = inputRefs.current.slice(0, code.length);
  }, [code]);
  
  // Обработка вставки из буфера обмена
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text/plain').trim();
    
    // Если вставленный текст содержит только цифры и его длина соответствует количеству полей
    if (/^\d+$/.test(pastedData) && pastedData.length <= code.length) {
      const newCode = [...code];
      
      // Заполняем поля вставленными цифрами
      for (let i = 0; i < pastedData.length; i++) {
        newCode[i] = pastedData[i];
      }
      
      setCode(newCode);
      
      // Устанавливаем фокус на следующее незаполненное поле или на последнее поле
      const focusIndex = Math.min(pastedData.length, code.length - 1);
      inputRefs.current[focusIndex]?.focus();
    }
  };
  
  // Обработка изменения значения в поле
  const handleChange = (index: number, value: string) => {
    // Принимаем только цифры
    if (!/^\d*$/.test(value)) return;
    
    const newValue = value.slice(-1); // Берем только последнюю цифру
    const newCode = [...code];
    newCode[index] = newValue;
    setCode(newCode);
    
    // Если ввели цифру, переходим к следующему полю
    if (newValue !== '' && index < code.length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };
  
  // Обработка нажатия клавиш
  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    // Обработка Backspace
    if (e.key === 'Backspace') {
      const newCode = [...code];
      
      // Если текущая ячейка пуста и это не первая ячейка, переходим к предыдущей и очищаем ее
      if (code[index] === '' && index > 0) {
        newCode[index - 1] = '';
        setCode(newCode);
        inputRefs.current[index - 1]?.focus();
      } else {
        // Очищаем текущую ячейку
        newCode[index] = '';
        setCode(newCode);
      }
      return;
    }
    
    // Обработка стрелок для навигации между полями
    if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
      return;
    }
    
    if (e.key === 'ArrowRight' && index < code.length - 1) {
      inputRefs.current[index + 1]?.focus();
      return;
    }
    
    // Обработка Delete для очистки текущего поля
    if (e.key === 'Delete') {
      const newCode = [...code];
      newCode[index] = '';
      setCode(newCode);
      return;
    }
    
    // Если нажата цифра, вводим ее напрямую (для клавиатуры)
    if (/^\d$/.test(e.key)) {
      const newCode = [...code];
      newCode[index] = e.key;
      setCode(newCode);
      
      // Переходим к следующему полю
      if (index < code.length - 1) {
        inputRefs.current[index + 1]?.focus();
      }
      
      // Предотвращаем стандартное поведение, чтобы цифра не добавлялась дважды
      e.preventDefault();
    }
  };
  
  const handleSubmit = async () => {
    const fullCode = code.join('');
    if (fullCode.length !== 4) return;

    setIsSubmitting(true);
    try {
      const response = await TRUST_API.authStrategy({ code: parseInt(fullCode, 10) });
      if (response.ok) {
        postEvent('web_app_trigger_haptic_feedback', { type: 'impact', impact_style: 'light' });
        navigate('/social-trade/create-strategy');
      } else {
        postEvent('web_app_trigger_haptic_feedback', { type: 'notification', notification_type: 'error' });
        toast.error(
          <ToastNotification title="Invalid code" />,
          { style: getToastStyle(), icon: <></> }
        );
        setCode(['', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch (error) {
      postEvent('web_app_trigger_haptic_feedback', { type: 'notification', notification_type: 'error' });
      toast.error(
        <ToastNotification title="Invalid code" />,
        { style: getToastStyle(), icon: <></> }
      );
      setCode(['', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleFollowClick = () => {
    utils.openLink('https://twitter.com/TractionEye');
  };
  
  const handleMessageClick = () => {
    utils.openLink('https://airtable.com/appAxnA7uU0n73J80/pagUoOCii6OPMWPZd/form');
  };
  
  return (
    <Container 
      maxWidth={false} 
      sx={{
        height: '100vh', 
        display: 'flex', 
        flexDirection: 'column',
        padding: '20px',
        background: '#060606',
        overflow: 'auto',
        paddingBottom: '120px',
      }}
    >
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Paper 
          elevation={0} 
          sx={{ 
            width: '100%', 
            borderRadius: '20px',
            padding: '16px',
            marginBottom: '40px',
            backgroundColor: 'rgba(255, 255, 255, 0.10)', 
            boxShadow: 'none',
          }}
        >
          <Typography component="h1" align="center" sx={{ color: 'white', fontWeight: 'bold', mb: '30px', fontSize: '26px' }}>
            Monetize your alpha trades
          </Typography>
          
          <Box 
            sx={{ display: 'flex', justifyContent: 'center', gap: '5px', mb: '22px' }}
            onPaste={handlePaste}
          >
            {code.map((digit, index) => (
              <TextField
                id={`code-input-${index}`}
                key={index}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                inputRef={el => inputRefs.current[index] = el}
                variant="outlined"
                autoComplete="off"
                inputProps={{ 
                  maxLength: 1, 
                  inputMode: 'numeric',
                  pattern: '[0-9]*',
                  style: { 
                    textAlign: 'center', 
                    fontSize: '26px',
                    fontWeight: '700',
                    color: 'white',
                    padding: '0px'
                  } 
                }}
                sx={{ 
                  width: '33px', 
                  height: '45px',
                  '& .MuiOutlinedInput-root': {
                    height: '100%',
                    borderRadius: 2,
                    border: '1.4px solid #FFD235',
                    backgroundColor: '#000',
                    '& fieldset': {
                      borderColor: 'transparent',
                    },
                    '&:hover fieldset': {
                      borderColor: 'transparent',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: 'transparent',
                    },
                  }
                }}
              />
            ))}
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: '32px' }}>
            <Typography sx={{ color: '#A6A9AE', fontSize: '12px', lineHeight: '18px' }}>
              Enter your Secret Key
            </Typography>
            <Box component="span" sx={{ ml: '8px', fontSize: '18px' }}>
              🗝️
            </Box>
          </Box>
          
          <Button 
            variant="contained" 
            fullWidth 
            onClick={handleSubmit}
            disabled={isSubmitting || code.join('').length !== 4}
            sx={{ 
                height: '48px',
                backgroundColor: '#E0E0E0', 
                color: 'black', 
                fontWeight: 500,
                fontSize: '16px',
                py: '9px',
                borderRadius: '10px',
                marginBottom: '14px',
                textTransform: 'none',
                '@media (hover: hover)': {
                    '&:hover': {
                        backgroundColor: '#E6C200',
                    },
                },
                '&:active': {
                    backgroundColor: '#E6C200',
                },
            }}
          >
            Enter
          </Button>
        </Paper>
        
        <Paper 
          elevation={0} 
          sx={{ 
            width: '100%', 
            borderRadius: '20px',
            padding: '30px 16px',
            backgroundColor: 'rgba(255, 255, 255, 0.10)', 
            boxShadow: 'none',
          }}
        >
          <Typography component="h2" align="center" sx={{ color: 'white', fontWeight: 700, mb: '20px', fontSize: '26px' }}>
            Want a Key?
          </Typography>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '10px', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: '20px'}}>
              <Typography variant="body1" sx={{ color: 'white', mr: '5px', fontSize: '12px', lineHeight: '22px' }}>
                1. 
              </Typography>
            <Link 
                component="button" 
                onClick={handleFollowClick} 
                sx={{ color: '#1C66E0', textDecoration: 'none', display: 'flex', alignItems: 'center', fontSize: '15px', lineHeight: '22px' }}
              >
                Follow on 
                <Box component="span" sx={{ ml: '5px', display: 'flex', alignItems: 'center' }}>
                  <TwitterIcon />
                </Box>
              </Link>
            </Box>
            
            <Box sx={{ display: 'flex', alignItems: 'center', ml: '20px' }}>
              <Typography variant="body1" sx={{ color: 'white', mr: '5px', fontSize: '12px', lineHeight: '22px' }}>
                2. 
              </Typography>
              <Link 
                component="button" 
                onClick={handleMessageClick} 
                sx={{ color: '#1C66E0', textDecoration: 'none', fontSize: '15px', lineHeight: '22px' }}
              >
                Join Early Access Waitlist
              </Link>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default TraderCode;