import { SxProps, Theme } from "@mui/material";

export const shareButtonStyles: SxProps<Theme> = {
    borderColor: "#FFD235", // Border color
    borderRadius: "8px", // Rounded corners
    textTransform: "none", // Disable uppercase text
    fontSize: "12px", // Font size
    color: '#F7F8FA',
    padding: "2px 3px", // Padding for button
    transition: "all 0.3s ease",
    lineHeight: "22px",
    height: "26px",
    width: "110px",
    "&:hover": {
        borderColor: "rgba(255, 255, 255, 0.5)", // Hover border color
        backgroundColor: "rgba(255, 255, 255, 0.1)", // Hover background
    },
};
