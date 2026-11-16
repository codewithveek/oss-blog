import { HStack, useColorModeValue } from "@chakra-ui/react";
import {
  FacebookShareButton,
  XShareButton,
  LinkedinShareButton,
  WhatsappShareButton,
  XIcon,
  EmailIcon,
  EmailShareButton,
  FacebookIcon,
  LinkedinIcon,
  WhatsappIcon,
} from "react-share";

export const ShareButtons: React.FC<{ url: string; title: string }> = ({
  url,
  title,
}) => {
  const iconBgColor = useColorModeValue(
    "var(--chakra-colors-gray-100)",
    "var(--chakra-colors-gray-700)"
  );
  const iconColor = useColorModeValue("#000000", "#FFFFFF");

  const shareButtonProps = {
    round: true,
    size: 32,
    bgStyle: { fill: iconBgColor },
    iconFillColor: iconColor,
  };

  return (
    <HStack spacing={4}>
      <FacebookShareButton url={url} title={title}>
        <FacebookIcon {...shareButtonProps} />
      </FacebookShareButton>
      <EmailShareButton
        subject={title}
        body={`Hi, I found this useful article, check it out`}
        url={url}
        title={title}
      >
        <EmailIcon {...shareButtonProps} />
      </EmailShareButton>

      <XShareButton url={url} text={title}>
        <XIcon {...shareButtonProps} />
      </XShareButton>

      <LinkedinShareButton url={url}>
        <LinkedinIcon {...shareButtonProps} />
      </LinkedinShareButton>

      <WhatsappShareButton url={url} message={title}>
        <WhatsappIcon {...shareButtonProps} />
      </WhatsappShareButton>
    </HStack>
  );
};
