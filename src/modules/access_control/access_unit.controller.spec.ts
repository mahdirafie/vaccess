import { Test, TestingModule } from '@nestjs/testing';
import { AccessUnitController } from '../../access_unit/access_unit.controller';

describe('AccessUnitController', () => {
  let controller: AccessUnitController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AccessUnitController],
    }).compile();

    controller = module.get<AccessUnitController>(AccessUnitController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
