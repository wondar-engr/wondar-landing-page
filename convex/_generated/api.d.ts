/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as crons_bigTenReminders from "../crons/bigTenReminders.js";
import type * as crons_bigTenSummary from "../crons/bigTenSummary.js";
import type * as crons_bookingContext from "../crons/bookingContext.js";
import type * as crons_bookingFns from "../crons/bookingFns.js";
import type * as crons_bookingReminders from "../crons/bookingReminders.js";
import type * as crons_bookings from "../crons/bookings.js";
import type * as crons_debts from "../crons/debts.js";
import type * as crons_quoteFns from "../crons/quoteFns.js";
import type * as crons_suspensions from "../crons/suspensions.js";
import type * as data_bigTenRoster from "../data/bigTenRoster.js";
import type * as data_categoryTaxCodes from "../data/categoryTaxCodes.js";
import type * as data_categoryTree from "../data/categoryTree.js";
import type * as email from "../email.js";
import type * as http from "../http.js";
import type * as lib_admin_alerts_queries from "../lib/admin/alerts/queries.js";
import type * as lib_admin_bigTen_mutations from "../lib/admin/bigTen/mutations.js";
import type * as lib_admin_bigTen_queries from "../lib/admin/bigTen/queries.js";
import type * as lib_admin_bookings_mutations from "../lib/admin/bookings/mutations.js";
import type * as lib_admin_bookings_noShow from "../lib/admin/bookings/noShow.js";
import type * as lib_admin_bookings_queries from "../lib/admin/bookings/queries.js";
import type * as lib_admin_dashboard from "../lib/admin/dashboard.js";
import type * as lib_admin_debts_queries from "../lib/admin/debts/queries.js";
import type * as lib_admin_disputes_queries from "../lib/admin/disputes/queries.js";
import type * as lib_admin_feedback_mutations from "../lib/admin/feedback/mutations.js";
import type * as lib_admin_feedback_queries from "../lib/admin/feedback/queries.js";
import type * as lib_admin_messages_mutations from "../lib/admin/messages/mutations.js";
import type * as lib_admin_messages_queries from "../lib/admin/messages/queries.js";
import type * as lib_admin_payments_mutations from "../lib/admin/payments/mutations.js";
import type * as lib_admin_payments_queries from "../lib/admin/payments/queries.js";
import type * as lib_admin_platformProfits_queries from "../lib/admin/platformProfits/queries.js";
import type * as lib_admin_profile from "../lib/admin/profile.js";
import type * as lib_admin_search_queries from "../lib/admin/search/queries.js";
import type * as lib_admin_services from "../lib/admin/services.js";
import type * as lib_admin_services_mutations from "../lib/admin/services/mutations.js";
import type * as lib_admin_services_queries from "../lib/admin/services/queries.js";
import type * as lib_admin_stripe_actions from "../lib/admin/stripe/actions.js";
import type * as lib_admin_systemConfig from "../lib/admin/systemConfig.js";
import type * as lib_admin_user_creatives from "../lib/admin/user/creatives.js";
import type * as lib_admin_user_queries from "../lib/admin/user/queries.js";
import type * as lib_admin_user_reschedules from "../lib/admin/user/reschedules.js";
import type * as lib_admin_user_strikes from "../lib/admin/user/strikes.js";
import type * as lib_admin_users from "../lib/admin/users.js";
import type * as lib_appActions_connect from "../lib/appActions/connect.js";
import type * as lib_appActions_notifications from "../lib/appActions/notifications.js";
import type * as lib_appActions_telegramNames from "../lib/appActions/telegramNames.js";
import type * as lib_appActions_twilioActions from "../lib/appActions/twilioActions.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_emailActions from "../lib/emailActions.js";
import type * as lib_internalMuts_auth from "../lib/internalMuts/auth.js";
import type * as lib_internalMuts_cancellationRefunds from "../lib/internalMuts/cancellationRefunds.js";
import type * as lib_internalMuts_creatives from "../lib/internalMuts/creatives.js";
import type * as lib_internalMuts_refunds from "../lib/internalMuts/refunds.js";
import type * as lib_internalMuts_stripe from "../lib/internalMuts/stripe.js";
import type * as lib_internalMuts_tax from "../lib/internalMuts/tax.js";
import type * as lib_internalQueries_auth from "../lib/internalQueries/auth.js";
import type * as lib_internalQueries_bookings from "../lib/internalQueries/bookings.js";
import type * as lib_internalQueries_profiles from "../lib/internalQueries/profiles.js";
import type * as lib_internalQueries_settings from "../lib/internalQueries/settings.js";
import type * as lib_internalQueries_stripe from "../lib/internalQueries/stripe.js";
import type * as lib_internalQueries_tax from "../lib/internalQueries/tax.js";
import type * as lib_internalQueries_transactions from "../lib/internalQueries/transactions.js";
import type * as lib_notifications_index from "../lib/notifications/index.js";
import type * as lib_public_contact_mutations from "../lib/public/contact/mutations.js";
import type * as lib_public_deletion_mutations from "../lib/public/deletion/mutations.js";
import type * as lib_public_publicFns from "../lib/public/publicFns.js";
import type * as lib_stripe_backfill from "../lib/stripe/backfill.js";
import type * as lib_stripe_checkout from "../lib/stripe/checkout.js";
import type * as lib_stripe_connect from "../lib/stripe/connect.js";
import type * as lib_stripe_connectMutations from "../lib/stripe/connectMutations.js";
import type * as lib_stripe_connectQueries from "../lib/stripe/connectQueries.js";
import type * as lib_stripe_customerActions from "../lib/stripe/customerActions.js";
import type * as lib_stripe_customerHelpers from "../lib/stripe/customerHelpers.js";
import type * as lib_stripe_customerMutations from "../lib/stripe/customerMutations.js";
import type * as lib_stripe_customerQueries from "../lib/stripe/customerQueries.js";
import type * as lib_stripe_earnings from "../lib/stripe/earnings.js";
import type * as lib_stripe_feeActions from "../lib/stripe/feeActions.js";
import type * as lib_stripe_fees from "../lib/stripe/fees.js";
import type * as lib_stripe_index from "../lib/stripe/index.js";
import type * as lib_stripe_paymentTax from "../lib/stripe/paymentTax.js";
import type * as lib_stripe_payments from "../lib/stripe/payments.js";
import type * as lib_stripe_refundActions from "../lib/stripe/refundActions.js";
import type * as lib_stripe_taxPreview from "../lib/stripe/taxPreview.js";
import type * as lib_stripe_testing from "../lib/stripe/testing.js";
import type * as lib_system_appStatusFns from "../lib/system/appStatusFns.js";
import type * as lib_system_appVersionFns from "../lib/system/appVersionFns.js";
import type * as lib_system_fuelPrices from "../lib/system/fuelPrices.js";
import type * as lib_testers_mutations from "../lib/testers/mutations.js";
import type * as lib_testers_queries from "../lib/testers/queries.js";
import type * as lib_user_client_bookingFns from "../lib/user/client/bookingFns.js";
import type * as lib_user_client_clientDashboardFns from "../lib/user/client/clientDashboardFns.js";
import type * as lib_user_client_clientProfileFns from "../lib/user/client/clientProfileFns.js";
import type * as lib_user_client_core from "../lib/user/client/core.js";
import type * as lib_user_client_creativeFns from "../lib/user/client/creativeFns.js";
import type * as lib_user_client_favoriteFns from "../lib/user/client/favoriteFns.js";
import type * as lib_user_client_profile from "../lib/user/client/profile.js";
import type * as lib_user_client_serviceFns from "../lib/user/client/serviceFns.js";
import type * as lib_user_client_transactionFns from "../lib/user/client/transactionFns.js";
import type * as lib_user_core_appStatusFns from "../lib/user/core/appStatusFns.js";
import type * as lib_user_core_disputeFns from "../lib/user/core/disputeFns.js";
import type * as lib_user_core_feedback from "../lib/user/core/feedback.js";
import type * as lib_user_core_messagingFns from "../lib/user/core/messagingFns.js";
import type * as lib_user_core_notifications from "../lib/user/core/notifications.js";
import type * as lib_user_core_presenceFns from "../lib/user/core/presenceFns.js";
import type * as lib_user_core_quotes_constants from "../lib/user/core/quotes/constants.js";
import type * as lib_user_core_quotes_helpers from "../lib/user/core/quotes/helpers.js";
import type * as lib_user_core_quotes_mutations from "../lib/user/core/quotes/mutations.js";
import type * as lib_user_core_quotes_queries from "../lib/user/core/quotes/queries.js";
import type * as lib_user_core_refundFns from "../lib/user/core/refundFns.js";
import type * as lib_user_core_rescheduleFns from "../lib/user/core/rescheduleFns.js";
import type * as lib_user_core_reviewFns from "../lib/user/core/reviewFns.js";
import type * as lib_user_core_settingsFns from "../lib/user/core/settingsFns.js";
import type * as lib_user_core_supportFns from "../lib/user/core/supportFns.js";
import type * as lib_user_core_supports from "../lib/user/core/supports.js";
import type * as lib_user_core_suspensionFns from "../lib/user/core/suspensionFns.js";
import type * as lib_user_core_systemConfigFns from "../lib/user/core/systemConfigFns.js";
import type * as lib_user_core_tagFns from "../lib/user/core/tagFns.js";
import type * as lib_user_creative_bookingFns from "../lib/user/creative/bookingFns.js";
import type * as lib_user_creative_dashboardFns from "../lib/user/creative/dashboardFns.js";
import type * as lib_user_creative_discoverFns from "../lib/user/creative/discoverFns.js";
import type * as lib_user_creative_portfolioFns from "../lib/user/creative/portfolioFns.js";
import type * as lib_user_creative_postFns from "../lib/user/creative/postFns.js";
import type * as lib_user_creative_profile from "../lib/user/creative/profile.js";
import type * as lib_user_creative_profileFns from "../lib/user/creative/profileFns.js";
import type * as lib_user_creative_quotes_mutations from "../lib/user/creative/quotes/mutations.js";
import type * as lib_user_creative_quotes_queries from "../lib/user/creative/quotes/queries.js";
import type * as lib_user_creative_service from "../lib/user/creative/service.js";
import type * as lib_user_creative_strikeFns from "../lib/user/creative/strikeFns.js";
import type * as lib_user_profile from "../lib/user/profile.js";
import type * as lib_user_serviceCategories from "../lib/user/serviceCategories.js";
import type * as lib_user_userSettings from "../lib/user/userSettings.js";
import type * as lib_waitlist_core from "../lib/waitlist/core.js";
import type * as locations from "../locations.js";
import type * as migrations_cleanSlate from "../migrations/cleanSlate.js";
import type * as migrations_expandServiceHours from "../migrations/expandServiceHours.js";
import type * as migrations_inspectPayoutSettings from "../migrations/inspectPayoutSettings.js";
import type * as migrations_seedCategoryTree from "../migrations/seedCategoryTree.js";
import type * as migrations_seedWorkingHours from "../migrations/seedWorkingHours.js";
import type * as migrations_setManualPayouts from "../migrations/setManualPayouts.js";
import type * as push from "../push.js";
import type * as r2 from "../r2.js";
import type * as scripts_backfillOfflineSettlement from "../scripts/backfillOfflineSettlement.js";
import type * as scripts_backfillRefunds from "../scripts/backfillRefunds.js";
import type * as scripts_bigTen from "../scripts/bigTen.js";
import type * as scripts_cancelledRefunds from "../scripts/cancelledRefunds.js";
import type * as scripts_categoryTaxCodes from "../scripts/categoryTaxCodes.js";
import type * as scripts_creativeProfiles from "../scripts/creativeProfiles.js";
import type * as scripts_fixReversedStatuses from "../scripts/fixReversedStatuses.js";
import type * as scripts_platformLedger from "../scripts/platformLedger.js";
import type * as scripts_refundAudit from "../scripts/refundAudit.js";
import type * as scripts_refundTotals from "../scripts/refundTotals.js";
import type * as scripts_roles from "../scripts/roles.js";
import type * as scripts_stripeBalance from "../scripts/stripeBalance.js";
import type * as scripts_taxCodeCheck from "../scripts/taxCodeCheck.js";
import type * as scripts_taxTestSetup from "../scripts/taxTestSetup.js";
import type * as scripts_userSettings from "../scripts/userSettings.js";
import type * as scripts_users from "../scripts/users.js";
import type * as seed_systemConfig from "../seed/systemConfig.js";
import type * as stripe_handlers_accountHandlers from "../stripe/handlers/accountHandlers.js";
import type * as stripe_handlers_index from "../stripe/handlers/index.js";
import type * as stripe_handlers_paymentHandlers from "../stripe/handlers/paymentHandlers.js";
import type * as stripe_handlers_payoutHandlers from "../stripe/handlers/payoutHandlers.js";
import type * as stripe_handlers_transferHandlers from "../stripe/handlers/transferHandlers.js";
import type * as stripe_index from "../stripe/index.js";
import type * as stripe_ledger from "../stripe/ledger.js";
import type * as stripe_payoutReconcile from "../stripe/payoutReconcile.js";
import type * as stripe_webhookEvents from "../stripe/webhookEvents.js";
import type * as stripe_webhookHandler from "../stripe/webhookHandler.js";
import type * as stripe_webhooks from "../stripe/webhooks.js";
import type * as tests_notifications from "../tests/notifications.js";
import type * as tests_public from "../tests/public.js";
import type * as twilio from "../twilio.js";
import type * as unions from "../unions.js";
import type * as utils_access from "../utils/access.js";
import type * as utils_bookingPrice from "../utils/bookingPrice.js";
import type * as utils_constants_alerts from "../utils/constants/alerts.js";
import type * as utils_constants_bigTen from "../utils/constants/bigTen.js";
import type * as utils_constants_bookingBadges from "../utils/constants/bookingBadges.js";
import type * as utils_constants_bookingTimings from "../utils/constants/bookingTimings.js";
import type * as utils_constants_cancellations from "../utils/constants/cancellations.js";
import type * as utils_constants_debtCollection from "../utils/constants/debtCollection.js";
import type * as utils_constants_debts from "../utils/constants/debts.js";
import type * as utils_constants_fees from "../utils/constants/fees.js";
import type * as utils_constants_fuel from "../utils/constants/fuel.js";
import type * as utils_constants_reschedule from "../utils/constants/reschedule.js";
import type * as utils_constants_search from "../utils/constants/search.js";
import type * as utils_constants_strikes from "../utils/constants/strikes.js";
import type * as utils_constants_stripeFees from "../utils/constants/stripeFees.js";
import type * as utils_constants_tax from "../utils/constants/tax.js";
import type * as utils_constants_time from "../utils/constants/time.js";
import type * as utils_constants_travel from "../utils/constants/travel.js";
import type * as utils_devMode from "../utils/devMode.js";
import type * as utils_emails_AssignedEmail from "../utils/emails/AssignedEmail.js";
import type * as utils_emails_ContactReceivedEmail from "../utils/emails/ContactReceivedEmail.js";
import type * as utils_emails_clientOnboardingEmail from "../utils/emails/clientOnboardingEmail.js";
import type * as utils_emails_components_BaseEmail from "../utils/emails/components/BaseEmail.js";
import type * as utils_emails_components_emailLayout from "../utils/emails/components/emailLayout.js";
import type * as utils_emails_creativeOnboardingEmail from "../utils/emails/creativeOnboardingEmail.js";
import type * as utils_emails_deletion_DeletionRequestEmail from "../utils/emails/deletion/DeletionRequestEmail.js";
import type * as utils_emails_emailService from "../utils/emails/emailService.js";
import type * as utils_emails_magicLink from "../utils/emails/magicLink.js";
import type * as utils_emails_resetPassword from "../utils/emails/resetPassword.js";
import type * as utils_emails_sendEmail from "../utils/emails/sendEmail.js";
import type * as utils_emails_testers_BigTenGuideEmail from "../utils/emails/testers/BigTenGuideEmail.js";
import type * as utils_emails_testers_BigTenMessageEmail from "../utils/emails/testers/BigTenMessageEmail.js";
import type * as utils_emails_testers_BigTenWelcomeEmail from "../utils/emails/testers/BigTenWelcomeEmail.js";
import type * as utils_emails_testers_TesterConfirmationEmail from "../utils/emails/testers/TesterConfirmationEmail.js";
import type * as utils_emails_testers_TesterRejectionEmail from "../utils/emails/testers/TesterRejectionEmail.js";
import type * as utils_emails_testers_TesterWelcomeEmail from "../utils/emails/testers/TesterWelcomeEmail.js";
import type * as utils_emails_verifyEmail from "../utils/emails/verifyEmail.js";
import type * as utils_emails_verifyOTP from "../utils/emails/verifyOTP.js";
import type * as utils_emails_waitlistConfirmationEmail from "../utils/emails/waitlistConfirmationEmail.js";
import type * as utils_emails_welcomeEmail from "../utils/emails/welcomeEmail.js";
import type * as utils_errorUtils from "../utils/errorUtils.js";
import type * as utils_feeSettings from "../utils/feeSettings.js";
import type * as utils_fuel from "../utils/fuel.js";
import type * as utils_helpers from "../utils/helpers.js";
import type * as utils_helpers_address from "../utils/helpers/address.js";
import type * as utils_helpers_adminAlerts from "../utils/helpers/adminAlerts.js";
import type * as utils_helpers_auth from "../utils/helpers/auth.js";
import type * as utils_helpers_availability from "../utils/helpers/availability.js";
import type * as utils_helpers_bigTen from "../utils/helpers/bigTen.js";
import type * as utils_helpers_bookingFees from "../utils/helpers/bookingFees.js";
import type * as utils_helpers_bookingLists from "../utils/helpers/bookingLists.js";
import type * as utils_helpers_bookingLocation from "../utils/helpers/bookingLocation.js";
import type * as utils_helpers_bookingMoney from "../utils/helpers/bookingMoney.js";
import type * as utils_helpers_bookings from "../utils/helpers/bookings.js";
import type * as utils_helpers_cancellationRefund from "../utils/helpers/cancellationRefund.js";
import type * as utils_helpers_cancellations from "../utils/helpers/cancellations.js";
import type * as utils_helpers_config from "../utils/helpers/config.js";
import type * as utils_helpers_creative from "../utils/helpers/creative.js";
import type * as utils_helpers_error from "../utils/helpers/error.js";
import type * as utils_helpers_incomingBalance from "../utils/helpers/incomingBalance.js";
import type * as utils_helpers_profile from "../utils/helpers/profile.js";
import type * as utils_helpers_quoteTravel from "../utils/helpers/quoteTravel.js";
import type * as utils_helpers_reschedules from "../utils/helpers/reschedules.js";
import type * as utils_helpers_strikes from "../utils/helpers/strikes.js";
import type * as utils_helpers_stripe from "../utils/helpers/stripe.js";
import type * as utils_helpers_stripeReversal from "../utils/helpers/stripeReversal.js";
import type * as utils_helpers_suspensions from "../utils/helpers/suspensions.js";
import type * as utils_helpers_tax from "../utils/helpers/tax.js";
import type * as utils_helpers_taxAdjustments from "../utils/helpers/taxAdjustments.js";
import type * as utils_helpers_taxSettings from "../utils/helpers/taxSettings.js";
import type * as utils_helpers_taxText from "../utils/helpers/taxText.js";
import type * as utils_helpers_telegramText from "../utils/helpers/telegramText.js";
import type * as utils_helpers_travel from "../utils/helpers/travel.js";
import type * as utils_helpers_types from "../utils/helpers/types.js";
import type * as utils_limits from "../utils/limits.js";
import type * as utils_moneyTotals from "../utils/moneyTotals.js";
import type * as utils_moneyTrail from "../utils/moneyTrail.js";
import type * as utils_netEarnings from "../utils/netEarnings.js";
import type * as utils_paymentConfig from "../utils/paymentConfig.js";
import type * as utils_payoutFee from "../utils/payoutFee.js";
import type * as utils_pendingRequest from "../utils/pendingRequest.js";
import type * as utils_refundPolicy from "../utils/refundPolicy.js";
import type * as utils_strikes from "../utils/strikes.js";
import type * as utils_stripeFee from "../utils/stripeFee.js";
import type * as utils_time from "../utils/time.js";
import type * as utils_travelFee from "../utils/travelFee.js";
import type * as utils_types_alerts from "../utils/types/alerts.js";
import type * as utils_types_bookingPrice from "../utils/types/bookingPrice.js";
import type * as utils_types_common from "../utils/types/common.js";
import type * as utils_types_fuel from "../utils/types/fuel.js";
import type * as utils_types_location from "../utils/types/location.js";
import type * as utils_types_money from "../utils/types/money.js";
import type * as utils_types_search from "../utils/types/search.js";
import type * as utils_types_tax from "../utils/types/tax.js";
import type * as utils_types_telegram from "../utils/types/telegram.js";
import type * as utils_userSettings from "../utils/userSettings.js";
import type * as utils_version from "../utils/version.js";
import type * as validators_place from "../validators/place.js";
import type * as validators_tax from "../validators/tax.js";
import type * as validators_unions_bookings from "../validators/unions/bookings.js";
import type * as validators_unions_content from "../validators/unions/content.js";
import type * as validators_unions_disputes from "../validators/unions/disputes.js";
import type * as validators_unions_payments from "../validators/unions/payments.js";
import type * as validators_unions_quotes from "../validators/unions/quotes.js";
import type * as validators_unions_services from "../validators/unions/services.js";
import type * as validators_unions_system from "../validators/unions/system.js";
import type * as validators_unions_users from "../validators/unions/users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  crons: typeof crons;
  "crons/bigTenReminders": typeof crons_bigTenReminders;
  "crons/bigTenSummary": typeof crons_bigTenSummary;
  "crons/bookingContext": typeof crons_bookingContext;
  "crons/bookingFns": typeof crons_bookingFns;
  "crons/bookingReminders": typeof crons_bookingReminders;
  "crons/bookings": typeof crons_bookings;
  "crons/debts": typeof crons_debts;
  "crons/quoteFns": typeof crons_quoteFns;
  "crons/suspensions": typeof crons_suspensions;
  "data/bigTenRoster": typeof data_bigTenRoster;
  "data/categoryTaxCodes": typeof data_categoryTaxCodes;
  "data/categoryTree": typeof data_categoryTree;
  email: typeof email;
  http: typeof http;
  "lib/admin/alerts/queries": typeof lib_admin_alerts_queries;
  "lib/admin/bigTen/mutations": typeof lib_admin_bigTen_mutations;
  "lib/admin/bigTen/queries": typeof lib_admin_bigTen_queries;
  "lib/admin/bookings/mutations": typeof lib_admin_bookings_mutations;
  "lib/admin/bookings/noShow": typeof lib_admin_bookings_noShow;
  "lib/admin/bookings/queries": typeof lib_admin_bookings_queries;
  "lib/admin/dashboard": typeof lib_admin_dashboard;
  "lib/admin/debts/queries": typeof lib_admin_debts_queries;
  "lib/admin/disputes/queries": typeof lib_admin_disputes_queries;
  "lib/admin/feedback/mutations": typeof lib_admin_feedback_mutations;
  "lib/admin/feedback/queries": typeof lib_admin_feedback_queries;
  "lib/admin/messages/mutations": typeof lib_admin_messages_mutations;
  "lib/admin/messages/queries": typeof lib_admin_messages_queries;
  "lib/admin/payments/mutations": typeof lib_admin_payments_mutations;
  "lib/admin/payments/queries": typeof lib_admin_payments_queries;
  "lib/admin/platformProfits/queries": typeof lib_admin_platformProfits_queries;
  "lib/admin/profile": typeof lib_admin_profile;
  "lib/admin/search/queries": typeof lib_admin_search_queries;
  "lib/admin/services": typeof lib_admin_services;
  "lib/admin/services/mutations": typeof lib_admin_services_mutations;
  "lib/admin/services/queries": typeof lib_admin_services_queries;
  "lib/admin/stripe/actions": typeof lib_admin_stripe_actions;
  "lib/admin/systemConfig": typeof lib_admin_systemConfig;
  "lib/admin/user/creatives": typeof lib_admin_user_creatives;
  "lib/admin/user/queries": typeof lib_admin_user_queries;
  "lib/admin/user/reschedules": typeof lib_admin_user_reschedules;
  "lib/admin/user/strikes": typeof lib_admin_user_strikes;
  "lib/admin/users": typeof lib_admin_users;
  "lib/appActions/connect": typeof lib_appActions_connect;
  "lib/appActions/notifications": typeof lib_appActions_notifications;
  "lib/appActions/telegramNames": typeof lib_appActions_telegramNames;
  "lib/appActions/twilioActions": typeof lib_appActions_twilioActions;
  "lib/auth": typeof lib_auth;
  "lib/emailActions": typeof lib_emailActions;
  "lib/internalMuts/auth": typeof lib_internalMuts_auth;
  "lib/internalMuts/cancellationRefunds": typeof lib_internalMuts_cancellationRefunds;
  "lib/internalMuts/creatives": typeof lib_internalMuts_creatives;
  "lib/internalMuts/refunds": typeof lib_internalMuts_refunds;
  "lib/internalMuts/stripe": typeof lib_internalMuts_stripe;
  "lib/internalMuts/tax": typeof lib_internalMuts_tax;
  "lib/internalQueries/auth": typeof lib_internalQueries_auth;
  "lib/internalQueries/bookings": typeof lib_internalQueries_bookings;
  "lib/internalQueries/profiles": typeof lib_internalQueries_profiles;
  "lib/internalQueries/settings": typeof lib_internalQueries_settings;
  "lib/internalQueries/stripe": typeof lib_internalQueries_stripe;
  "lib/internalQueries/tax": typeof lib_internalQueries_tax;
  "lib/internalQueries/transactions": typeof lib_internalQueries_transactions;
  "lib/notifications/index": typeof lib_notifications_index;
  "lib/public/contact/mutations": typeof lib_public_contact_mutations;
  "lib/public/deletion/mutations": typeof lib_public_deletion_mutations;
  "lib/public/publicFns": typeof lib_public_publicFns;
  "lib/stripe/backfill": typeof lib_stripe_backfill;
  "lib/stripe/checkout": typeof lib_stripe_checkout;
  "lib/stripe/connect": typeof lib_stripe_connect;
  "lib/stripe/connectMutations": typeof lib_stripe_connectMutations;
  "lib/stripe/connectQueries": typeof lib_stripe_connectQueries;
  "lib/stripe/customerActions": typeof lib_stripe_customerActions;
  "lib/stripe/customerHelpers": typeof lib_stripe_customerHelpers;
  "lib/stripe/customerMutations": typeof lib_stripe_customerMutations;
  "lib/stripe/customerQueries": typeof lib_stripe_customerQueries;
  "lib/stripe/earnings": typeof lib_stripe_earnings;
  "lib/stripe/feeActions": typeof lib_stripe_feeActions;
  "lib/stripe/fees": typeof lib_stripe_fees;
  "lib/stripe/index": typeof lib_stripe_index;
  "lib/stripe/paymentTax": typeof lib_stripe_paymentTax;
  "lib/stripe/payments": typeof lib_stripe_payments;
  "lib/stripe/refundActions": typeof lib_stripe_refundActions;
  "lib/stripe/taxPreview": typeof lib_stripe_taxPreview;
  "lib/stripe/testing": typeof lib_stripe_testing;
  "lib/system/appStatusFns": typeof lib_system_appStatusFns;
  "lib/system/appVersionFns": typeof lib_system_appVersionFns;
  "lib/system/fuelPrices": typeof lib_system_fuelPrices;
  "lib/testers/mutations": typeof lib_testers_mutations;
  "lib/testers/queries": typeof lib_testers_queries;
  "lib/user/client/bookingFns": typeof lib_user_client_bookingFns;
  "lib/user/client/clientDashboardFns": typeof lib_user_client_clientDashboardFns;
  "lib/user/client/clientProfileFns": typeof lib_user_client_clientProfileFns;
  "lib/user/client/core": typeof lib_user_client_core;
  "lib/user/client/creativeFns": typeof lib_user_client_creativeFns;
  "lib/user/client/favoriteFns": typeof lib_user_client_favoriteFns;
  "lib/user/client/profile": typeof lib_user_client_profile;
  "lib/user/client/serviceFns": typeof lib_user_client_serviceFns;
  "lib/user/client/transactionFns": typeof lib_user_client_transactionFns;
  "lib/user/core/appStatusFns": typeof lib_user_core_appStatusFns;
  "lib/user/core/disputeFns": typeof lib_user_core_disputeFns;
  "lib/user/core/feedback": typeof lib_user_core_feedback;
  "lib/user/core/messagingFns": typeof lib_user_core_messagingFns;
  "lib/user/core/notifications": typeof lib_user_core_notifications;
  "lib/user/core/presenceFns": typeof lib_user_core_presenceFns;
  "lib/user/core/quotes/constants": typeof lib_user_core_quotes_constants;
  "lib/user/core/quotes/helpers": typeof lib_user_core_quotes_helpers;
  "lib/user/core/quotes/mutations": typeof lib_user_core_quotes_mutations;
  "lib/user/core/quotes/queries": typeof lib_user_core_quotes_queries;
  "lib/user/core/refundFns": typeof lib_user_core_refundFns;
  "lib/user/core/rescheduleFns": typeof lib_user_core_rescheduleFns;
  "lib/user/core/reviewFns": typeof lib_user_core_reviewFns;
  "lib/user/core/settingsFns": typeof lib_user_core_settingsFns;
  "lib/user/core/supportFns": typeof lib_user_core_supportFns;
  "lib/user/core/supports": typeof lib_user_core_supports;
  "lib/user/core/suspensionFns": typeof lib_user_core_suspensionFns;
  "lib/user/core/systemConfigFns": typeof lib_user_core_systemConfigFns;
  "lib/user/core/tagFns": typeof lib_user_core_tagFns;
  "lib/user/creative/bookingFns": typeof lib_user_creative_bookingFns;
  "lib/user/creative/dashboardFns": typeof lib_user_creative_dashboardFns;
  "lib/user/creative/discoverFns": typeof lib_user_creative_discoverFns;
  "lib/user/creative/portfolioFns": typeof lib_user_creative_portfolioFns;
  "lib/user/creative/postFns": typeof lib_user_creative_postFns;
  "lib/user/creative/profile": typeof lib_user_creative_profile;
  "lib/user/creative/profileFns": typeof lib_user_creative_profileFns;
  "lib/user/creative/quotes/mutations": typeof lib_user_creative_quotes_mutations;
  "lib/user/creative/quotes/queries": typeof lib_user_creative_quotes_queries;
  "lib/user/creative/service": typeof lib_user_creative_service;
  "lib/user/creative/strikeFns": typeof lib_user_creative_strikeFns;
  "lib/user/profile": typeof lib_user_profile;
  "lib/user/serviceCategories": typeof lib_user_serviceCategories;
  "lib/user/userSettings": typeof lib_user_userSettings;
  "lib/waitlist/core": typeof lib_waitlist_core;
  locations: typeof locations;
  "migrations/cleanSlate": typeof migrations_cleanSlate;
  "migrations/expandServiceHours": typeof migrations_expandServiceHours;
  "migrations/inspectPayoutSettings": typeof migrations_inspectPayoutSettings;
  "migrations/seedCategoryTree": typeof migrations_seedCategoryTree;
  "migrations/seedWorkingHours": typeof migrations_seedWorkingHours;
  "migrations/setManualPayouts": typeof migrations_setManualPayouts;
  push: typeof push;
  r2: typeof r2;
  "scripts/backfillOfflineSettlement": typeof scripts_backfillOfflineSettlement;
  "scripts/backfillRefunds": typeof scripts_backfillRefunds;
  "scripts/bigTen": typeof scripts_bigTen;
  "scripts/cancelledRefunds": typeof scripts_cancelledRefunds;
  "scripts/categoryTaxCodes": typeof scripts_categoryTaxCodes;
  "scripts/creativeProfiles": typeof scripts_creativeProfiles;
  "scripts/fixReversedStatuses": typeof scripts_fixReversedStatuses;
  "scripts/platformLedger": typeof scripts_platformLedger;
  "scripts/refundAudit": typeof scripts_refundAudit;
  "scripts/refundTotals": typeof scripts_refundTotals;
  "scripts/roles": typeof scripts_roles;
  "scripts/stripeBalance": typeof scripts_stripeBalance;
  "scripts/taxCodeCheck": typeof scripts_taxCodeCheck;
  "scripts/taxTestSetup": typeof scripts_taxTestSetup;
  "scripts/userSettings": typeof scripts_userSettings;
  "scripts/users": typeof scripts_users;
  "seed/systemConfig": typeof seed_systemConfig;
  "stripe/handlers/accountHandlers": typeof stripe_handlers_accountHandlers;
  "stripe/handlers/index": typeof stripe_handlers_index;
  "stripe/handlers/paymentHandlers": typeof stripe_handlers_paymentHandlers;
  "stripe/handlers/payoutHandlers": typeof stripe_handlers_payoutHandlers;
  "stripe/handlers/transferHandlers": typeof stripe_handlers_transferHandlers;
  "stripe/index": typeof stripe_index;
  "stripe/ledger": typeof stripe_ledger;
  "stripe/payoutReconcile": typeof stripe_payoutReconcile;
  "stripe/webhookEvents": typeof stripe_webhookEvents;
  "stripe/webhookHandler": typeof stripe_webhookHandler;
  "stripe/webhooks": typeof stripe_webhooks;
  "tests/notifications": typeof tests_notifications;
  "tests/public": typeof tests_public;
  twilio: typeof twilio;
  unions: typeof unions;
  "utils/access": typeof utils_access;
  "utils/bookingPrice": typeof utils_bookingPrice;
  "utils/constants/alerts": typeof utils_constants_alerts;
  "utils/constants/bigTen": typeof utils_constants_bigTen;
  "utils/constants/bookingBadges": typeof utils_constants_bookingBadges;
  "utils/constants/bookingTimings": typeof utils_constants_bookingTimings;
  "utils/constants/cancellations": typeof utils_constants_cancellations;
  "utils/constants/debtCollection": typeof utils_constants_debtCollection;
  "utils/constants/debts": typeof utils_constants_debts;
  "utils/constants/fees": typeof utils_constants_fees;
  "utils/constants/fuel": typeof utils_constants_fuel;
  "utils/constants/reschedule": typeof utils_constants_reschedule;
  "utils/constants/search": typeof utils_constants_search;
  "utils/constants/strikes": typeof utils_constants_strikes;
  "utils/constants/stripeFees": typeof utils_constants_stripeFees;
  "utils/constants/tax": typeof utils_constants_tax;
  "utils/constants/time": typeof utils_constants_time;
  "utils/constants/travel": typeof utils_constants_travel;
  "utils/devMode": typeof utils_devMode;
  "utils/emails/AssignedEmail": typeof utils_emails_AssignedEmail;
  "utils/emails/ContactReceivedEmail": typeof utils_emails_ContactReceivedEmail;
  "utils/emails/clientOnboardingEmail": typeof utils_emails_clientOnboardingEmail;
  "utils/emails/components/BaseEmail": typeof utils_emails_components_BaseEmail;
  "utils/emails/components/emailLayout": typeof utils_emails_components_emailLayout;
  "utils/emails/creativeOnboardingEmail": typeof utils_emails_creativeOnboardingEmail;
  "utils/emails/deletion/DeletionRequestEmail": typeof utils_emails_deletion_DeletionRequestEmail;
  "utils/emails/emailService": typeof utils_emails_emailService;
  "utils/emails/magicLink": typeof utils_emails_magicLink;
  "utils/emails/resetPassword": typeof utils_emails_resetPassword;
  "utils/emails/sendEmail": typeof utils_emails_sendEmail;
  "utils/emails/testers/BigTenGuideEmail": typeof utils_emails_testers_BigTenGuideEmail;
  "utils/emails/testers/BigTenMessageEmail": typeof utils_emails_testers_BigTenMessageEmail;
  "utils/emails/testers/BigTenWelcomeEmail": typeof utils_emails_testers_BigTenWelcomeEmail;
  "utils/emails/testers/TesterConfirmationEmail": typeof utils_emails_testers_TesterConfirmationEmail;
  "utils/emails/testers/TesterRejectionEmail": typeof utils_emails_testers_TesterRejectionEmail;
  "utils/emails/testers/TesterWelcomeEmail": typeof utils_emails_testers_TesterWelcomeEmail;
  "utils/emails/verifyEmail": typeof utils_emails_verifyEmail;
  "utils/emails/verifyOTP": typeof utils_emails_verifyOTP;
  "utils/emails/waitlistConfirmationEmail": typeof utils_emails_waitlistConfirmationEmail;
  "utils/emails/welcomeEmail": typeof utils_emails_welcomeEmail;
  "utils/errorUtils": typeof utils_errorUtils;
  "utils/feeSettings": typeof utils_feeSettings;
  "utils/fuel": typeof utils_fuel;
  "utils/helpers": typeof utils_helpers;
  "utils/helpers/address": typeof utils_helpers_address;
  "utils/helpers/adminAlerts": typeof utils_helpers_adminAlerts;
  "utils/helpers/auth": typeof utils_helpers_auth;
  "utils/helpers/availability": typeof utils_helpers_availability;
  "utils/helpers/bigTen": typeof utils_helpers_bigTen;
  "utils/helpers/bookingFees": typeof utils_helpers_bookingFees;
  "utils/helpers/bookingLists": typeof utils_helpers_bookingLists;
  "utils/helpers/bookingLocation": typeof utils_helpers_bookingLocation;
  "utils/helpers/bookingMoney": typeof utils_helpers_bookingMoney;
  "utils/helpers/bookings": typeof utils_helpers_bookings;
  "utils/helpers/cancellationRefund": typeof utils_helpers_cancellationRefund;
  "utils/helpers/cancellations": typeof utils_helpers_cancellations;
  "utils/helpers/config": typeof utils_helpers_config;
  "utils/helpers/creative": typeof utils_helpers_creative;
  "utils/helpers/error": typeof utils_helpers_error;
  "utils/helpers/incomingBalance": typeof utils_helpers_incomingBalance;
  "utils/helpers/profile": typeof utils_helpers_profile;
  "utils/helpers/quoteTravel": typeof utils_helpers_quoteTravel;
  "utils/helpers/reschedules": typeof utils_helpers_reschedules;
  "utils/helpers/strikes": typeof utils_helpers_strikes;
  "utils/helpers/stripe": typeof utils_helpers_stripe;
  "utils/helpers/stripeReversal": typeof utils_helpers_stripeReversal;
  "utils/helpers/suspensions": typeof utils_helpers_suspensions;
  "utils/helpers/tax": typeof utils_helpers_tax;
  "utils/helpers/taxAdjustments": typeof utils_helpers_taxAdjustments;
  "utils/helpers/taxSettings": typeof utils_helpers_taxSettings;
  "utils/helpers/taxText": typeof utils_helpers_taxText;
  "utils/helpers/telegramText": typeof utils_helpers_telegramText;
  "utils/helpers/travel": typeof utils_helpers_travel;
  "utils/helpers/types": typeof utils_helpers_types;
  "utils/limits": typeof utils_limits;
  "utils/moneyTotals": typeof utils_moneyTotals;
  "utils/moneyTrail": typeof utils_moneyTrail;
  "utils/netEarnings": typeof utils_netEarnings;
  "utils/paymentConfig": typeof utils_paymentConfig;
  "utils/payoutFee": typeof utils_payoutFee;
  "utils/pendingRequest": typeof utils_pendingRequest;
  "utils/refundPolicy": typeof utils_refundPolicy;
  "utils/strikes": typeof utils_strikes;
  "utils/stripeFee": typeof utils_stripeFee;
  "utils/time": typeof utils_time;
  "utils/travelFee": typeof utils_travelFee;
  "utils/types/alerts": typeof utils_types_alerts;
  "utils/types/bookingPrice": typeof utils_types_bookingPrice;
  "utils/types/common": typeof utils_types_common;
  "utils/types/fuel": typeof utils_types_fuel;
  "utils/types/location": typeof utils_types_location;
  "utils/types/money": typeof utils_types_money;
  "utils/types/search": typeof utils_types_search;
  "utils/types/tax": typeof utils_types_tax;
  "utils/types/telegram": typeof utils_types_telegram;
  "utils/userSettings": typeof utils_userSettings;
  "utils/version": typeof utils_version;
  "validators/place": typeof validators_place;
  "validators/tax": typeof validators_tax;
  "validators/unions/bookings": typeof validators_unions_bookings;
  "validators/unions/content": typeof validators_unions_content;
  "validators/unions/disputes": typeof validators_unions_disputes;
  "validators/unions/payments": typeof validators_unions_payments;
  "validators/unions/quotes": typeof validators_unions_quotes;
  "validators/unions/services": typeof validators_unions_services;
  "validators/unions/system": typeof validators_unions_system;
  "validators/unions/users": typeof validators_unions_users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  resend: {
    lib: {
      cancelEmail: FunctionReference<
        "mutation",
        "internal",
        { emailId: string },
        null
      >;
      cleanupAbandonedEmails: FunctionReference<
        "mutation",
        "internal",
        { olderThan?: number },
        null
      >;
      cleanupOldEmails: FunctionReference<
        "mutation",
        "internal",
        { olderThan?: number },
        null
      >;
      createManualEmail: FunctionReference<
        "mutation",
        "internal",
        {
          from: string;
          headers?: Array<{ name: string; value: string }>;
          replyTo?: Array<string>;
          subject: string;
          to: Array<string> | string;
        },
        string
      >;
      get: FunctionReference<
        "query",
        "internal",
        { emailId: string },
        {
          bcc?: Array<string>;
          bounced?: boolean;
          cc?: Array<string>;
          clicked?: boolean;
          complained: boolean;
          createdAt: number;
          deliveryDelayed?: boolean;
          errorMessage?: string;
          failed?: boolean;
          finalizedAt: number;
          from: string;
          headers?: Array<{ name: string; value: string }>;
          html?: string;
          opened: boolean;
          replyTo: Array<string>;
          resendId?: string;
          segment: number;
          status:
            | "waiting"
            | "queued"
            | "cancelled"
            | "sent"
            | "delivered"
            | "delivery_delayed"
            | "bounced"
            | "failed";
          subject?: string;
          template?: {
            id: string;
            variables?: Record<string, string | number>;
          };
          text?: string;
          to: Array<string>;
        } | null
      >;
      getStatus: FunctionReference<
        "query",
        "internal",
        { emailId: string },
        {
          bounced: boolean;
          clicked: boolean;
          complained: boolean;
          deliveryDelayed: boolean;
          errorMessage: string | null;
          failed: boolean;
          opened: boolean;
          status:
            | "waiting"
            | "queued"
            | "cancelled"
            | "sent"
            | "delivered"
            | "delivery_delayed"
            | "bounced"
            | "failed";
        } | null
      >;
      handleEmailEvent: FunctionReference<
        "mutation",
        "internal",
        { event: any },
        null
      >;
      sendEmail: FunctionReference<
        "mutation",
        "internal",
        {
          bcc?: Array<string>;
          cc?: Array<string>;
          from: string;
          headers?: Array<{ name: string; value: string }>;
          html?: string;
          options: {
            apiKey: string;
            initialBackoffMs: number;
            onEmailEvent?: { fnHandle: string };
            retryAttempts: number;
            testMode: boolean;
          };
          replyTo?: Array<string>;
          subject?: string;
          template?: {
            id: string;
            variables?: Record<string, string | number>;
          };
          text?: string;
          to: Array<string>;
        },
        string
      >;
      updateManualEmail: FunctionReference<
        "mutation",
        "internal",
        {
          emailId: string;
          errorMessage?: string;
          resendId?: string;
          status:
            | "waiting"
            | "queued"
            | "cancelled"
            | "sent"
            | "delivered"
            | "delivery_delayed"
            | "bounced"
            | "failed";
        },
        null
      >;
    };
  };
  betterAuth: {
    adapter: {
      create: FunctionReference<
        "mutation",
        "internal",
        {
          input:
            | {
                data: {
                  createdAt: number;
                  displayUsername?: null | string;
                  email: string;
                  emailVerified: boolean;
                  image?: null | string;
                  isAnonymous?: null | boolean;
                  name: string;
                  phoneNumber?: null | string;
                  phoneNumberVerified?: null | boolean;
                  twoFactorEnabled?: null | boolean;
                  updatedAt: number;
                  userId?: null | string;
                  username?: null | string;
                };
                model: "user";
              }
            | {
                data: {
                  createdAt: number;
                  expiresAt: number;
                  ipAddress?: null | string;
                  token: string;
                  updatedAt: number;
                  userAgent?: null | string;
                  userId: string;
                };
                model: "session";
              }
            | {
                data: {
                  accessToken?: null | string;
                  accessTokenExpiresAt?: null | number;
                  accountId: string;
                  createdAt: number;
                  idToken?: null | string;
                  password?: null | string;
                  providerId: string;
                  refreshToken?: null | string;
                  refreshTokenExpiresAt?: null | number;
                  scope?: null | string;
                  updatedAt: number;
                  userId: string;
                };
                model: "account";
              }
            | {
                data: {
                  createdAt: number;
                  expiresAt: number;
                  identifier: string;
                  updatedAt: number;
                  value: string;
                };
                model: "verification";
              }
            | {
                data: { backupCodes: string; secret: string; userId: string };
                model: "twoFactor";
              }
            | {
                data: {
                  aaguid?: null | string;
                  backedUp: boolean;
                  counter: number;
                  createdAt?: null | number;
                  credentialID: string;
                  deviceType: string;
                  name?: null | string;
                  publicKey: string;
                  transports?: null | string;
                  userId: string;
                };
                model: "passkey";
              }
            | {
                data: {
                  clientId?: null | string;
                  clientSecret?: null | string;
                  createdAt?: null | number;
                  disabled?: null | boolean;
                  icon?: null | string;
                  metadata?: null | string;
                  name?: null | string;
                  redirectURLs?: null | string;
                  type?: null | string;
                  updatedAt?: null | number;
                  userId?: null | string;
                };
                model: "oauthApplication";
              }
            | {
                data: {
                  accessToken?: null | string;
                  accessTokenExpiresAt?: null | number;
                  clientId?: null | string;
                  createdAt?: null | number;
                  refreshToken?: null | string;
                  refreshTokenExpiresAt?: null | number;
                  scopes?: null | string;
                  updatedAt?: null | number;
                  userId?: null | string;
                };
                model: "oauthAccessToken";
              }
            | {
                data: {
                  clientId?: null | string;
                  consentGiven?: null | boolean;
                  createdAt?: null | number;
                  scopes?: null | string;
                  updatedAt?: null | number;
                  userId?: null | string;
                };
                model: "oauthConsent";
              }
            | {
                data: {
                  createdAt: number;
                  privateKey: string;
                  publicKey: string;
                };
                model: "jwks";
              }
            | {
                data: {
                  count?: null | number;
                  key?: null | string;
                  lastRequest?: null | number;
                };
                model: "rateLimit";
              };
          onCreateHandle?: string;
          select?: Array<string>;
        },
        any
      >;
      deleteMany: FunctionReference<
        "mutation",
        "internal",
        {
          input:
            | {
                model: "user";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "email"
                    | "emailVerified"
                    | "image"
                    | "createdAt"
                    | "updatedAt"
                    | "twoFactorEnabled"
                    | "isAnonymous"
                    | "username"
                    | "displayUsername"
                    | "phoneNumber"
                    | "phoneNumberVerified"
                    | "userId"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "session";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "expiresAt"
                    | "token"
                    | "createdAt"
                    | "updatedAt"
                    | "ipAddress"
                    | "userAgent"
                    | "userId"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "account";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "accountId"
                    | "providerId"
                    | "userId"
                    | "accessToken"
                    | "refreshToken"
                    | "idToken"
                    | "accessTokenExpiresAt"
                    | "refreshTokenExpiresAt"
                    | "scope"
                    | "password"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "verification";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "identifier"
                    | "value"
                    | "expiresAt"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "twoFactor";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "secret" | "backupCodes" | "userId" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "passkey";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "publicKey"
                    | "userId"
                    | "credentialID"
                    | "counter"
                    | "deviceType"
                    | "backedUp"
                    | "transports"
                    | "createdAt"
                    | "aaguid"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthApplication";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "icon"
                    | "metadata"
                    | "clientId"
                    | "clientSecret"
                    | "redirectURLs"
                    | "type"
                    | "disabled"
                    | "userId"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthAccessToken";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "accessToken"
                    | "refreshToken"
                    | "accessTokenExpiresAt"
                    | "refreshTokenExpiresAt"
                    | "clientId"
                    | "userId"
                    | "scopes"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthConsent";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "clientId"
                    | "userId"
                    | "scopes"
                    | "createdAt"
                    | "updatedAt"
                    | "consentGiven"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "jwks";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "publicKey" | "privateKey" | "createdAt" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "rateLimit";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "key" | "count" | "lastRequest" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              };
          onDeleteHandle?: string;
          paginationOpts: {
            cursor: string | null;
            endCursor?: string | null;
            id?: number;
            maximumBytesRead?: number;
            maximumRowsRead?: number;
            numItems: number;
          };
        },
        any
      >;
      deleteOne: FunctionReference<
        "mutation",
        "internal",
        {
          input:
            | {
                model: "user";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "email"
                    | "emailVerified"
                    | "image"
                    | "createdAt"
                    | "updatedAt"
                    | "twoFactorEnabled"
                    | "isAnonymous"
                    | "username"
                    | "displayUsername"
                    | "phoneNumber"
                    | "phoneNumberVerified"
                    | "userId"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "session";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "expiresAt"
                    | "token"
                    | "createdAt"
                    | "updatedAt"
                    | "ipAddress"
                    | "userAgent"
                    | "userId"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "account";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "accountId"
                    | "providerId"
                    | "userId"
                    | "accessToken"
                    | "refreshToken"
                    | "idToken"
                    | "accessTokenExpiresAt"
                    | "refreshTokenExpiresAt"
                    | "scope"
                    | "password"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "verification";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "identifier"
                    | "value"
                    | "expiresAt"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "twoFactor";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "secret" | "backupCodes" | "userId" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "passkey";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "publicKey"
                    | "userId"
                    | "credentialID"
                    | "counter"
                    | "deviceType"
                    | "backedUp"
                    | "transports"
                    | "createdAt"
                    | "aaguid"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthApplication";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "icon"
                    | "metadata"
                    | "clientId"
                    | "clientSecret"
                    | "redirectURLs"
                    | "type"
                    | "disabled"
                    | "userId"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthAccessToken";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "accessToken"
                    | "refreshToken"
                    | "accessTokenExpiresAt"
                    | "refreshTokenExpiresAt"
                    | "clientId"
                    | "userId"
                    | "scopes"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthConsent";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "clientId"
                    | "userId"
                    | "scopes"
                    | "createdAt"
                    | "updatedAt"
                    | "consentGiven"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "jwks";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "publicKey" | "privateKey" | "createdAt" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "rateLimit";
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "key" | "count" | "lastRequest" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              };
          onDeleteHandle?: string;
        },
        any
      >;
      findMany: FunctionReference<
        "query",
        "internal",
        {
          join?: any;
          limit?: number;
          model:
            | "user"
            | "session"
            | "account"
            | "verification"
            | "twoFactor"
            | "passkey"
            | "oauthApplication"
            | "oauthAccessToken"
            | "oauthConsent"
            | "jwks"
            | "rateLimit";
          offset?: number;
          paginationOpts: {
            cursor: string | null;
            endCursor?: string | null;
            id?: number;
            maximumBytesRead?: number;
            maximumRowsRead?: number;
            numItems: number;
          };
          sortBy?: { direction: "asc" | "desc"; field: string };
          where?: Array<{
            connector?: "AND" | "OR";
            field: string;
            operator?:
              | "lt"
              | "lte"
              | "gt"
              | "gte"
              | "eq"
              | "in"
              | "not_in"
              | "ne"
              | "contains"
              | "starts_with"
              | "ends_with";
            value:
              | string
              | number
              | boolean
              | Array<string>
              | Array<number>
              | null;
          }>;
        },
        any
      >;
      findOne: FunctionReference<
        "query",
        "internal",
        {
          join?: any;
          model:
            | "user"
            | "session"
            | "account"
            | "verification"
            | "twoFactor"
            | "passkey"
            | "oauthApplication"
            | "oauthAccessToken"
            | "oauthConsent"
            | "jwks"
            | "rateLimit";
          select?: Array<string>;
          where?: Array<{
            connector?: "AND" | "OR";
            field: string;
            operator?:
              | "lt"
              | "lte"
              | "gt"
              | "gte"
              | "eq"
              | "in"
              | "not_in"
              | "ne"
              | "contains"
              | "starts_with"
              | "ends_with";
            value:
              | string
              | number
              | boolean
              | Array<string>
              | Array<number>
              | null;
          }>;
        },
        any
      >;
      updateMany: FunctionReference<
        "mutation",
        "internal",
        {
          input:
            | {
                model: "user";
                update: {
                  createdAt?: number;
                  displayUsername?: null | string;
                  email?: string;
                  emailVerified?: boolean;
                  image?: null | string;
                  isAnonymous?: null | boolean;
                  name?: string;
                  phoneNumber?: null | string;
                  phoneNumberVerified?: null | boolean;
                  twoFactorEnabled?: null | boolean;
                  updatedAt?: number;
                  userId?: null | string;
                  username?: null | string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "email"
                    | "emailVerified"
                    | "image"
                    | "createdAt"
                    | "updatedAt"
                    | "twoFactorEnabled"
                    | "isAnonymous"
                    | "username"
                    | "displayUsername"
                    | "phoneNumber"
                    | "phoneNumberVerified"
                    | "userId"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "session";
                update: {
                  createdAt?: number;
                  expiresAt?: number;
                  ipAddress?: null | string;
                  token?: string;
                  updatedAt?: number;
                  userAgent?: null | string;
                  userId?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "expiresAt"
                    | "token"
                    | "createdAt"
                    | "updatedAt"
                    | "ipAddress"
                    | "userAgent"
                    | "userId"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "account";
                update: {
                  accessToken?: null | string;
                  accessTokenExpiresAt?: null | number;
                  accountId?: string;
                  createdAt?: number;
                  idToken?: null | string;
                  password?: null | string;
                  providerId?: string;
                  refreshToken?: null | string;
                  refreshTokenExpiresAt?: null | number;
                  scope?: null | string;
                  updatedAt?: number;
                  userId?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "accountId"
                    | "providerId"
                    | "userId"
                    | "accessToken"
                    | "refreshToken"
                    | "idToken"
                    | "accessTokenExpiresAt"
                    | "refreshTokenExpiresAt"
                    | "scope"
                    | "password"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "verification";
                update: {
                  createdAt?: number;
                  expiresAt?: number;
                  identifier?: string;
                  updatedAt?: number;
                  value?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "identifier"
                    | "value"
                    | "expiresAt"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "twoFactor";
                update: {
                  backupCodes?: string;
                  secret?: string;
                  userId?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "secret" | "backupCodes" | "userId" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "passkey";
                update: {
                  aaguid?: null | string;
                  backedUp?: boolean;
                  counter?: number;
                  createdAt?: null | number;
                  credentialID?: string;
                  deviceType?: string;
                  name?: null | string;
                  publicKey?: string;
                  transports?: null | string;
                  userId?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "publicKey"
                    | "userId"
                    | "credentialID"
                    | "counter"
                    | "deviceType"
                    | "backedUp"
                    | "transports"
                    | "createdAt"
                    | "aaguid"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthApplication";
                update: {
                  clientId?: null | string;
                  clientSecret?: null | string;
                  createdAt?: null | number;
                  disabled?: null | boolean;
                  icon?: null | string;
                  metadata?: null | string;
                  name?: null | string;
                  redirectURLs?: null | string;
                  type?: null | string;
                  updatedAt?: null | number;
                  userId?: null | string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "icon"
                    | "metadata"
                    | "clientId"
                    | "clientSecret"
                    | "redirectURLs"
                    | "type"
                    | "disabled"
                    | "userId"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthAccessToken";
                update: {
                  accessToken?: null | string;
                  accessTokenExpiresAt?: null | number;
                  clientId?: null | string;
                  createdAt?: null | number;
                  refreshToken?: null | string;
                  refreshTokenExpiresAt?: null | number;
                  scopes?: null | string;
                  updatedAt?: null | number;
                  userId?: null | string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "accessToken"
                    | "refreshToken"
                    | "accessTokenExpiresAt"
                    | "refreshTokenExpiresAt"
                    | "clientId"
                    | "userId"
                    | "scopes"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthConsent";
                update: {
                  clientId?: null | string;
                  consentGiven?: null | boolean;
                  createdAt?: null | number;
                  scopes?: null | string;
                  updatedAt?: null | number;
                  userId?: null | string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "clientId"
                    | "userId"
                    | "scopes"
                    | "createdAt"
                    | "updatedAt"
                    | "consentGiven"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "jwks";
                update: {
                  createdAt?: number;
                  privateKey?: string;
                  publicKey?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "publicKey" | "privateKey" | "createdAt" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "rateLimit";
                update: {
                  count?: null | number;
                  key?: null | string;
                  lastRequest?: null | number;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "key" | "count" | "lastRequest" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              };
          onUpdateHandle?: string;
          paginationOpts: {
            cursor: string | null;
            endCursor?: string | null;
            id?: number;
            maximumBytesRead?: number;
            maximumRowsRead?: number;
            numItems: number;
          };
        },
        any
      >;
      updateOne: FunctionReference<
        "mutation",
        "internal",
        {
          input:
            | {
                model: "user";
                update: {
                  createdAt?: number;
                  displayUsername?: null | string;
                  email?: string;
                  emailVerified?: boolean;
                  image?: null | string;
                  isAnonymous?: null | boolean;
                  name?: string;
                  phoneNumber?: null | string;
                  phoneNumberVerified?: null | boolean;
                  twoFactorEnabled?: null | boolean;
                  updatedAt?: number;
                  userId?: null | string;
                  username?: null | string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "email"
                    | "emailVerified"
                    | "image"
                    | "createdAt"
                    | "updatedAt"
                    | "twoFactorEnabled"
                    | "isAnonymous"
                    | "username"
                    | "displayUsername"
                    | "phoneNumber"
                    | "phoneNumberVerified"
                    | "userId"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "session";
                update: {
                  createdAt?: number;
                  expiresAt?: number;
                  ipAddress?: null | string;
                  token?: string;
                  updatedAt?: number;
                  userAgent?: null | string;
                  userId?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "expiresAt"
                    | "token"
                    | "createdAt"
                    | "updatedAt"
                    | "ipAddress"
                    | "userAgent"
                    | "userId"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "account";
                update: {
                  accessToken?: null | string;
                  accessTokenExpiresAt?: null | number;
                  accountId?: string;
                  createdAt?: number;
                  idToken?: null | string;
                  password?: null | string;
                  providerId?: string;
                  refreshToken?: null | string;
                  refreshTokenExpiresAt?: null | number;
                  scope?: null | string;
                  updatedAt?: number;
                  userId?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "accountId"
                    | "providerId"
                    | "userId"
                    | "accessToken"
                    | "refreshToken"
                    | "idToken"
                    | "accessTokenExpiresAt"
                    | "refreshTokenExpiresAt"
                    | "scope"
                    | "password"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "verification";
                update: {
                  createdAt?: number;
                  expiresAt?: number;
                  identifier?: string;
                  updatedAt?: number;
                  value?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "identifier"
                    | "value"
                    | "expiresAt"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "twoFactor";
                update: {
                  backupCodes?: string;
                  secret?: string;
                  userId?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "secret" | "backupCodes" | "userId" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "passkey";
                update: {
                  aaguid?: null | string;
                  backedUp?: boolean;
                  counter?: number;
                  createdAt?: null | number;
                  credentialID?: string;
                  deviceType?: string;
                  name?: null | string;
                  publicKey?: string;
                  transports?: null | string;
                  userId?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "publicKey"
                    | "userId"
                    | "credentialID"
                    | "counter"
                    | "deviceType"
                    | "backedUp"
                    | "transports"
                    | "createdAt"
                    | "aaguid"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthApplication";
                update: {
                  clientId?: null | string;
                  clientSecret?: null | string;
                  createdAt?: null | number;
                  disabled?: null | boolean;
                  icon?: null | string;
                  metadata?: null | string;
                  name?: null | string;
                  redirectURLs?: null | string;
                  type?: null | string;
                  updatedAt?: null | number;
                  userId?: null | string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "name"
                    | "icon"
                    | "metadata"
                    | "clientId"
                    | "clientSecret"
                    | "redirectURLs"
                    | "type"
                    | "disabled"
                    | "userId"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthAccessToken";
                update: {
                  accessToken?: null | string;
                  accessTokenExpiresAt?: null | number;
                  clientId?: null | string;
                  createdAt?: null | number;
                  refreshToken?: null | string;
                  refreshTokenExpiresAt?: null | number;
                  scopes?: null | string;
                  updatedAt?: null | number;
                  userId?: null | string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "accessToken"
                    | "refreshToken"
                    | "accessTokenExpiresAt"
                    | "refreshTokenExpiresAt"
                    | "clientId"
                    | "userId"
                    | "scopes"
                    | "createdAt"
                    | "updatedAt"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "oauthConsent";
                update: {
                  clientId?: null | string;
                  consentGiven?: null | boolean;
                  createdAt?: null | number;
                  scopes?: null | string;
                  updatedAt?: null | number;
                  userId?: null | string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field:
                    | "clientId"
                    | "userId"
                    | "scopes"
                    | "createdAt"
                    | "updatedAt"
                    | "consentGiven"
                    | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "jwks";
                update: {
                  createdAt?: number;
                  privateKey?: string;
                  publicKey?: string;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "publicKey" | "privateKey" | "createdAt" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              }
            | {
                model: "rateLimit";
                update: {
                  count?: null | number;
                  key?: null | string;
                  lastRequest?: null | number;
                };
                where?: Array<{
                  connector?: "AND" | "OR";
                  field: "key" | "count" | "lastRequest" | "_id";
                  operator?:
                    | "lt"
                    | "lte"
                    | "gt"
                    | "gte"
                    | "eq"
                    | "in"
                    | "not_in"
                    | "ne"
                    | "contains"
                    | "starts_with"
                    | "ends_with";
                  value:
                    | string
                    | number
                    | boolean
                    | Array<string>
                    | Array<number>
                    | null;
                }>;
              };
          onUpdateHandle?: string;
        },
        any
      >;
    };
    adapterTest: {
      runCustomTests: FunctionReference<"action", "internal", any, any>;
      runTests: FunctionReference<"action", "internal", any, any>;
    };
  };
};
