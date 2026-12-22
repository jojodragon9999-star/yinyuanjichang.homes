import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import Layout from './Layout.vue';
import HomeFlagship from './components/HomeFlagship.vue';
import PriceDatabase from './components/PriceDatabase.vue';
import BrandDirectory from './components/BrandDirectory.vue';
import BrandProfileCard from './components/BrandProfileCard.vue';
import BudgetCalculator from './components/BudgetCalculator.vue';
import BrandCompare from './components/BrandCompare.vue';
import TrafficCalculator from './components/TrafficCalculator.vue';
import BreakevenCalculator from './components/BreakevenCalculator.vue';
import PerGbCalculator from './components/PerGbCalculator.vue';
import ClientCompatibility from './components/ClientCompatibility.vue';
import PriceHistoryView from './components/PriceHistoryView.vue';
import CouponDirectory from './components/CouponDirectory.vue';
import DataCharts from './components/DataCharts.vue';
import AffiliateCta from './components/AffiliateCta.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('HomeFlagship', HomeFlagship);
    app.component('PriceDatabase', PriceDatabase);
    app.component('BrandDirectory', BrandDirectory);
    app.component('BrandProfileCard', BrandProfileCard);
    app.component('BudgetCalculator', BudgetCalculator);
    app.component('BrandCompare', BrandCompare);
    app.component('TrafficCalculator', TrafficCalculator);
    app.component('BreakevenCalculator', BreakevenCalculator);
    app.component('PerGbCalculator', PerGbCalculator);
    app.component('ClientCompatibility', ClientCompatibility);
    app.component('PriceHistoryView', PriceHistoryView);
    app.component('CouponDirectory', CouponDirectory);
    app.component('DataCharts', DataCharts);
    app.component('AffiliateCta', AffiliateCta);
  }
} satisfies Theme;
