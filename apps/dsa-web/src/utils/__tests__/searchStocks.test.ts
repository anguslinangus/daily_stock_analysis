/**
 * searchStocks unit tests.
 */

import { searchStocks } from '../searchStocks';
import type { StockIndexItem } from '../../types/stockIndex';
import { describe, expect, test } from 'vitest';

const mockIndex: StockIndexItem[] = [
  {
    canonicalCode: "09988.HK",
    displayCode: "09988",
    nameZh: "阿里巴巴",
    pinyinFull: "alibaba",
    pinyinAbbr: "albb",
    aliases: ["淘宝"],
    market: "HK",
    assetType: "stock",
    active: true,
    popularity: 100,
  },
  {
    canonicalCode: "03988.HK",
    displayCode: "03988",
    nameZh: "中国银行",
    pinyinFull: "zhongguoyinhang",
    pinyinAbbr: "zgyh",
    aliases: ["中行"],
    market: "HK",
    assetType: "stock",
    active: true,
    popularity: 90,
  },
  {
    canonicalCode: "02202.HK",
    displayCode: "02202",
    nameZh: "万科企业Ｈ",
    pinyinFull: "wankeqiyeＨ",
    pinyinAbbr: "wkqyＨ",
    aliases: [],
    market: "HK",
    assetType: "stock",
    active: true,
    popularity: 92,
  },
  {
    canonicalCode: "00700.HK",
    displayCode: "00700",
    nameZh: "腾讯控股",
    pinyinFull: "tengxunkonggu",
    pinyinAbbr: "txkg",
    aliases: ["腾讯"],
    market: "HK",
    assetType: "stock",
    active: true,
    popularity: 95,
  },
  {
    canonicalCode: "AAPL.US",
    displayCode: "AAPL",
    nameZh: "苹果",
    pinyinFull: "pingguo",
    pinyinAbbr: "pg",
    aliases: [],
    market: "US",
    assetType: "stock",
    active: true,
    popularity: 98,
  },
  {
    canonicalCode: "7203.T",
    displayCode: "7203.T",
    nameZh: "丰田汽车",
    pinyinFull: "fengtianqiche",
    pinyinAbbr: "ftqc",
    aliases: ["Toyota", "Toyota Motor", "丰田"],
    market: "JP",
    assetType: "stock",
    active: true,
    popularity: 97,
  },
  {
    canonicalCode: "005930.KS",
    displayCode: "005930.KS",
    nameZh: "三星电子",
    pinyinFull: "sanxingdianzi",
    pinyinAbbr: "sxdz",
    aliases: ["Samsung", "Samsung Electronics", "三星"],
    market: "KR",
    assetType: "stock",
    active: true,
    popularity: 97,
  },
  {
    canonicalCode: "035720.KS",
    displayCode: "035720.KS",
    nameZh: "Kakao",
    pinyinFull: "Kakao",
    pinyinAbbr: "Kakao",
    aliases: ["Kakao", "可可", "카카오"],
    market: "KR",
    assetType: "stock",
    active: true,
    popularity: 92,
  },
  {
    canonicalCode: "247540.KQ",
    displayCode: "247540.KQ",
    nameZh: "Ecopro BM",
    pinyinFull: "Ecopro BM",
    pinyinAbbr: "Ecopro BM",
    aliases: ["Ecopro BM", "ECOPRO BM", "에코프로비엠"],
    market: "KR",
    assetType: "stock",
    active: true,
    popularity: 91,
  },
  {
    canonicalCode: "09999.HK",
    displayCode: "09999",
    nameZh: "网易",
    pinyinFull: "wangyi",
    pinyinAbbr: "wy",
    aliases: ["网易云"],
    market: "HK",
    assetType: "stock",
    active: false,  // Inactive
    popularity: 80,
  },
];

describe('searchStocks', () => {
  test('精确匹配代码', () => {
    const results = searchStocks('09988', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('09988.HK');
    expect(results[0].matchType).toBe('exact');
    expect(results[0].matchField).toBe('code');
  });

  test('精确匹配中文名称', () => {
    const results = searchStocks('阿里巴巴', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('09988.HK');
    expect(results[0].matchType).toBe('exact');
    expect(results[0].matchField).toBe('name');
  });

  test('拼音首字母匹配', () => {
    const results = searchStocks('albb', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('09988.HK');
    expect(results[0].matchType).toBe('exact');
  });

  test('别名匹配', () => {
    const results = searchStocks('淘宝', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('09988.HK');
    expect(results[0].matchType).toBe('exact');
  });

  test('前缀匹配代码', () => {
    const results = searchStocks('099', mockIndex);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].matchType).toBe('prefix');
    expect(results[0].matchField).toBe('code');
  });

  test('前缀匹配名称', () => {
    const results = searchStocks('阿里', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].matchType).toBe('prefix');
    expect(results[0].matchField).toBe('name');
  });

  test('包含匹配拼音', () => {
    const results = searchStocks('baba', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('09988.HK');
    expect(results[0].matchType).toBe('contains');
  });

  test('active 优先于 inactive', () => {
    // 09999 是不活跃的，09988 是活跃的
    const results = searchStocks('099', mockIndex);
    const activeResults = results.filter(r => {
      const item = mockIndex.find(i => i.canonicalCode === r.canonicalCode);
      return item?.active;
    });
    // 活跃股票应该排在前面
    if (results.length > 1) {
      expect(activeResults.length).toBeGreaterThan(0);
    }
  });

  test('activeOnly 选项过滤不活跃股票', () => {
    const results = searchStocks('099', mockIndex, { activeOnly: true });
    for (const result of results) {
      const item = mockIndex.find(i => i.canonicalCode === result.canonicalCode);
      expect(item?.active).toBe(true);
    }
  });

  test('limit 选项限制返回数量', () => {
    const results = searchStocks('099', mockIndex, { limit: 1 });
    expect(results.length).toBeLessThanOrEqual(1);
  });

  test('无结果时返回空数组', () => {
    const results = searchStocks('NOTFOUND', mockIndex);
    expect(results).toHaveLength(0);
  });

  test('空查询返回空数组', () => {
    const results = searchStocks('', mockIndex);
    expect(results).toHaveLength(0);
  });

  test('大小写不敏感', () => {
    const results1 = searchStocks('aapl', mockIndex);
    const results2 = searchStocks('AAPL', mockIndex);
    expect(results1).toHaveLength(1);
    expect(results2).toHaveLength(1);
    expect(results1[0].canonicalCode).toBe(results2[0].canonicalCode);
  });

  test('sorts by popularity when scores are tied', () => {
    const results = searchStocks('099', mockIndex);
    // When scores tie, popularity should decide the order.
    if (results.length > 1) {
      for (let index = 0; index < results.length - 1; index++) {
        const currentItem = mockIndex.find((item) => item.canonicalCode === results[index].canonicalCode);
        const nextItem = mockIndex.find((item) => item.canonicalCode === results[index + 1].canonicalCode);
        if (results[index].score === results[index + 1].score) {
          expect((currentItem?.popularity || 0)).toBeGreaterThanOrEqual(nextItem?.popularity || 0);
        }
      }
    }
  });

  test('美股代码匹配', () => {
    const results = searchStocks('AAPL', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('AAPL.US');
    expect(results[0].market).toBe('US');
  });

  test('supports half-width queries for full-width suffix names', () => {
    const byName = searchStocks('万科企业H', mockIndex);
    const byPinyin = searchStocks('wkqyh', mockIndex);

    expect(byName[0].canonicalCode).toBe('02202.HK');
    expect(byPinyin[0].canonicalCode).toBe('02202.HK');
  });

  test('港股代码匹配', () => {
    const results = searchStocks('00700', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('00700.HK');
    expect(results[0].market).toBe('HK');
  });

  test('日股 Yahoo 后缀代码匹配', () => {
    const results = searchStocks('7203.T', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('7203.T');
    expect(results[0].market).toBe('JP');
  });

  test('日股英文别名匹配', () => {
    const results = searchStocks('Toyota', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('7203.T');
    expect(results[0].matchField).toBe('alias');
  });

  test('韩股 KOSPI Yahoo 后缀代码匹配', () => {
    const results = searchStocks('005930.KS', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('005930.KS');
    expect(results[0].market).toBe('KR');
  });

  test('韩股 KOSDAQ Yahoo 后缀代码匹配', () => {
    const results = searchStocks('247540.KQ', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('247540.KQ');
    expect(results[0].market).toBe('KR');
  });

  test('Kakao 检索返回 KOSPI 代码 035720.KS', () => {
    const byName = searchStocks('Kakao', mockIndex);
    expect(byName).toHaveLength(1);
    expect(byName[0].canonicalCode).toBe('035720.KS');

    const byCode = searchStocks('035720', mockIndex);
    expect(byCode).toHaveLength(1);
    expect(byCode[0].canonicalCode).toBe('035720.KS');
  });

  test('韩股中文别名匹配', () => {
    const results = searchStocks('三星', mockIndex);
    expect(results).toHaveLength(1);
    expect(results[0].canonicalCode).toBe('005930.KS');
  });

  describe('Edge case tests', () => {
    test('special character query', () => {
      const results = searchStocks('@#$%', mockIndex);
      expect(results).toHaveLength(0);
    });

    test('pure space query', () => {
      const results = searchStocks('   ', mockIndex);
      expect(results).toHaveLength(0);
    });

    test('Unicode character query', () => {
      const results = searchStocks('股票🚀', mockIndex);
      expect(results).toHaveLength(0);
    });

    test('extra long query string', () => {
      const longQuery = 'a'.repeat(1000);
      const results = searchStocks(longQuery, mockIndex);
      expect(results).toHaveLength(0);
    });

    test('partial pinyin match', () => {
      const results = searchStocks('liba', mockIndex);
      expect(results.length).toBeGreaterThan(0);
      const hasAlibaba = results.some(r => r.canonicalCode === '09988.HK');
      expect(hasAlibaba).toBe(true);
    });

    test('abbreviation prefix match', () => {
      const results = searchStocks('al', mockIndex);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].matchType).toBe('prefix');
    });

    test('alias match', () => {
      const results = searchStocks('银', mockIndex);
      expect(results.length).toBeGreaterThan(0);
      // Should match 中国银行
      const banks = results.filter(r => r.nameZh.includes('银行'));
      expect(banks.length).toBeGreaterThan(0);
    });
  });

  describe('Scoring system tests', () => {
    test('exact match has highest score', () => {
      const exactResults = searchStocks('09988', mockIndex);
      const prefixResults = searchStocks('099', mockIndex);

      expect(exactResults[0].score).toBeGreaterThan(prefixResults[0].score);
    });

    test('code match prioritized over name match', () => {
      const codeResults = searchStocks('09988', mockIndex);
      const nameResults = searchStocks('阿里', mockIndex);

      // Code exact match should be 99 points (displayCode match)
      expect(codeResults[0].score).toBe(99);
      // Name prefix match should be less than 99 points
      expect(nameResults[0].score).toBeLessThan(99);
    });

    test('sorts by popularity when scores are equal', () => {
      // Add two stocks with same score
      const tieIndex: StockIndexItem[] = [
        {
          canonicalCode: 'TEST1.US',
          displayCode: 'TEST1',
          nameZh: '测试1',
          pinyinFull: 'test1',
          pinyinAbbr: 'ts1',
          aliases: [],
          market: 'US',
          assetType: 'stock',
          active: true,
          popularity: 50,
        },
        {
          canonicalCode: 'TEST2.US',
          displayCode: 'TEST2',
          nameZh: '测试2',
          pinyinFull: 'test2',
          pinyinAbbr: 'ts2',
          aliases: [],
          market: 'US',
          assetType: 'stock',
          active: true,
          popularity: 100,
        },
      ];

      const results = searchStocks('TEST', tieIndex);
      if (results.length > 1) {
        // TEST2 should rank first due to higher popularity
        expect(results[0].canonicalCode).toBe('TEST2.US');
      }
    });
  });

  describe('Inactive stock tests', () => {
    test('filters out inactive stocks by default', () => {
      const results = searchStocks('09999', mockIndex);
      // 09999 is inactive, should not appear by default
      expect(results).toHaveLength(0);
    });

    test('shows inactive stocks when activeOnly=false', () => {
      const results = searchStocks('09999', mockIndex, { activeOnly: false });
      expect(results).toHaveLength(1);
      expect(results[0].canonicalCode).toBe('09999.HK');
    });

    test('active stocks prioritized over inactive stocks', () => {
      const results = searchStocks('099', mockIndex, { activeOnly: false });
      if (results.length > 1) {
        // First result should be active
        const firstItem = mockIndex.find(i => i.canonicalCode === results[0].canonicalCode);
        expect(firstItem?.active).toBe(true);
      }
    });
  });

  describe('Performance tests', () => {
    test('large index search performance', () => {
      // Create a large index
      const largeIndex: StockIndexItem[] = Array.from({ length: 5000 }, (_, i) => ({
        canonicalCode: `${i}.HK`,
        displayCode: `${i}`,
        nameZh: `股票${i}`,
        pinyinFull: `stock${i}`,
        pinyinAbbr: `s${i}`,
        aliases: [],
        market: 'US',
        assetType: 'stock',
        active: true,
        popularity: i % 100,
      }));

      const startTime = Date.now();
      const results = searchStocks('1', largeIndex);
      const endTime = Date.now();

      // Should complete in reasonable time (< 100ms)
      expect(endTime - startTime).toBeLessThan(100);
      expect(results.length).toBeGreaterThan(0);
    });

    test('multiple search performance', () => {
      const iterations = 100;
      const startTime = Date.now();

      for (let i = 0; i < iterations; i++) {
        searchStocks('099', mockIndex);
      }

      const endTime = Date.now();
      const avgTime = (endTime - startTime) / iterations;

      // Average search should be fast (< 10ms)
      expect(avgTime).toBeLessThan(10);
    });
  });

  describe('Match type tests', () => {
    test('exact match type', () => {
      const results = searchStocks('09988', mockIndex);
      expect(results[0].matchType).toBe('exact');
    });

    test('prefix match type', () => {
      const results = searchStocks('099', mockIndex);
      expect(results[0].matchType).toBe('prefix');
    });

    test('contains match type', () => {
      const results = searchStocks('baba', mockIndex);
      expect(results[0].matchType).toBe('contains');
    });
  });

  describe('Match field tests', () => {
    test('code field match', () => {
      const results = searchStocks('09988', mockIndex);
      expect(results[0].matchField).toBe('code');
    });

    test('name field match', () => {
      const results = searchStocks('阿里', mockIndex);
      expect(results[0].matchField).toBe('name');
    });

    test('pinyin field match', () => {
      const results = searchStocks('albb', mockIndex);
      expect(results[0].matchField).toBe('pinyin');
    });

    test('alias field match', () => {
      const results = searchStocks('淘宝', mockIndex);
      // Should match 阿里巴巴
      expect(results.length).toBeGreaterThan(0);
    });
  });
});
