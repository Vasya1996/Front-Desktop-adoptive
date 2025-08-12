import { FC, ReactNode } from 'react';
import { BottomSheet, BottomSheetProps } from 'react-spring-bottom-sheet';
import 'react-spring-bottom-sheet/dist/style.css';

// Global styles for react-spring-bottom-sheet customization
const bottomSheetGlobalStyles = `
  :root {
    --rsbs-bg: #1C1C1E; /* Your desired background color */
    --rsbs-handle-bg: hsla(0, 0%, 0%, 0.14); /* Default or your preference */
    --rsbs-overlay-rounded: 30px; /* Set desired border radius */
  }
  [data-rsbs-overlay] {
    /* Ensure the direct overlay respects the rounded variable if not by default */
    /* border-top-left-radius: var(--rsbs-overlay-rounded) !important; */
    /* border-top-right-radius: var(--rsbs-overlay-rounded) !important; */
  }
  [data-rsbs-header] {
    padding: 0 !important;
    padding-top: 4px !important;
  }
`;

interface StyledBottomSheetProps extends Omit<BottomSheetProps, 'onDismiss'> {
    open: boolean;
    onClose: () => void;
    children: ReactNode;
    // Add any other specific props you want to pass to BottomSheet or the wrapper div
}

export const StyledBottomSheet: FC<StyledBottomSheetProps> = ({ 
    open,
    onClose, 
    children,
    ...rest 
}) => {
    return (
        <>
            <style>{bottomSheetGlobalStyles}</style>
            <BottomSheet
                open={open}
                onDismiss={onClose} // Map onClose to onDismiss
                // You can expose more BottomSheetProps like snapPoints, header, footer, etc.
                // For now, keeping it simple and passing the rest of the props.
                {...rest}
            >
                {/* 
                    The children will be rendered directly inside the sheet's content area. 
                    The styling of children (like DepositContent) should assume it's inside a container
                    that already has the desired background, top border, and top radius.
                    Thus, children should generally not apply these styles themselves.
                */}
                {children}
            </BottomSheet>
        </>
    );
}; 