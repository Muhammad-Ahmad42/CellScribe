<#ftl output_format="plainText">
<#assign hours = (linkExpiration / 60)?round?c>
${msg("cellscribeFrameBrand")}

${msg("cellscribeVerifyEmailHeading")}

${msg("cellscribeVerifyEmailIntro", user.email)}

${msg("cellscribeVerifyEmailLifetime", hours)}

${msg("cellscribeVerifyEmailAction")}
${msg("cellscribeFrameCopyLink")}
${link}

${msg("cellscribeVerifyEmailWhy")}
${msg("cellscribeFrameRepliesNotRead")}
${msg("cellscribeFrameSentBy")}
<#-- M2, generated from packages/emails by "pnpm run theme:keycloak"; edit the React Email source, not this file. -->
