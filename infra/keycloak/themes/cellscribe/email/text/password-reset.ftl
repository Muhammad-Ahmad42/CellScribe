<#ftl output_format="plainText">
<#assign minutes = linkExpiration?c>
${msg("cellscribeFrameBrand")}

${msg("cellscribePasswordResetHeading")}

${msg("cellscribePasswordResetIntro", user.email)}

${msg("cellscribePasswordResetLifetime", minutes)}

${msg("cellscribePasswordResetAction")}
${msg("cellscribeFrameCopyLink")}
${link}

${msg("cellscribePasswordResetWhy")}
${msg("cellscribeFrameRepliesNotRead")}
${msg("cellscribeFrameSentBy")}
<#-- M3, generated from packages/emails by "pnpm run theme:keycloak"; edit the React Email source, not this file. -->
